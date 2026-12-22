import React, { useCallback, useEffect, useState } from "react";
import { Box, Button, Flex, Heading, HStack, Input, Progress, Select, SimpleGrid, Text, VStack, useToast, IconButton } from "@chakra-ui/react";
import { AddIcon, DeleteIcon } from "@chakra-ui/icons";
import axios from "axios";
import { API_URL } from "../config";
import { categoriasSaida } from "../utils/categoriasSaida";

const fmt = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v || 0));
const fmtData = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR") : "—");

export default function Cartoes() {
  const [cartoes, setCartoes] = useState([]);
  const [form, setForm] = useState({ nome: "", limite: "", diaFechamento: 3, diaVencimento: 10 });
  const [compra, setCompra] = useState({});
  const toast = useToast();

  const carregar = useCallback(async () => {
    try { const { data } = await axios.get(`${API_URL}/cartoes`); setCartoes(data); }
    catch { toast({ title: "Erro ao carregar cartões", status: "error" }); }
  }, [toast]);
  useEffect(() => { carregar(); }, [carregar]);

  const criar = async () => {
    if (!form.nome || !form.limite) return;
    await axios.post(`${API_URL}/cartoes`, { ...form, limite: Number(String(form.limite).replace(",", ".")) });
    setForm({ nome: "", limite: "", diaFechamento: 3, diaVencimento: 10 });
    toast({ title: "Cartão criado", status: "success" }); carregar();
  };
  const excluir = async (id) => { await axios.delete(`${API_URL}/cartoes/${id}`); toast({ title: "Cartão excluído", status: "info" }); carregar(); };
  const comprar = async (id) => {
    const c = compra[id] || {};
    if (!c.descricao || !c.valorTotal) return;
    await axios.post(`${API_URL}/cartoes/${id}/compras`, {
      descricao: c.descricao, valorTotal: Number(String(c.valorTotal).replace(",", ".")),
      parcelas: Number(c.parcelas || 1), dataCompra: c.dataCompra || undefined, categoria: c.categoria || "outros",
    });
    setCompra((p) => ({ ...p, [id]: {} }));
    toast({ title: "Compra lançada nas faturas", status: "success" }); carregar();
  };
  const setC = (id, k, v) => setCompra((p) => ({ ...p, [id]: { ...(p[id] || {}), [k]: v } }));

  return (
    <Box maxW="1100px" mx="auto" p={{ base: 4, md: 8 }}>
      <Heading size="lg" mb={1}>Cartões</Heading>
      <Text color="whiteAlpha.700" mb={6}>Fatura, limite e parcelas — as parcelas entram sozinhas na projeção dos próximos meses.</Text>

      <Box bg="whiteAlpha.50" border="1px solid" borderColor="whiteAlpha.200" borderRadius="2xl" p={5} mb={6}>
        <Text fontWeight="bold" mb={3}>Novo cartão</Text>
        <Flex gap={3} wrap="wrap" align="end">
          <Input placeholder="Nome (ex.: Nubank)" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} maxW="220px" />
          <Input placeholder="Limite (R$)" inputMode="decimal" value={form.limite} onChange={(e) => setForm({ ...form, limite: e.target.value })} maxW="160px" />
          <Box>
            <Text as="label" htmlFor="dia-fechamento" display="block" fontSize="sm" color="whiteAlpha.700" mb={1}>Dia de fechamento</Text>
            <Input id="dia-fechamento" type="number" min="1" max="28" value={form.diaFechamento} onChange={(e) => setForm({ ...form, diaFechamento: Number(e.target.value) })} maxW="130px" />
          </Box>
          <Box>
            <Text as="label" htmlFor="dia-vencimento" display="block" fontSize="sm" color="whiteAlpha.700" mb={1}>Dia de vencimento</Text>
            <Input id="dia-vencimento" type="number" min="1" max="28" value={form.diaVencimento} onChange={(e) => setForm({ ...form, diaVencimento: Number(e.target.value) })} maxW="130px" />
          </Box>
          <Button colorScheme="purple" leftIcon={<AddIcon />} onClick={criar}>Adicionar</Button>
        </Flex>
        <Text fontSize="sm" color="whiteAlpha.600" mt={2}>Fechamento e vencimento são dias do mês, de 1 a 28.</Text>
      </Box>

      {cartoes.length === 0 && <Text color="whiteAlpha.700">Nenhum cartão ainda. Adicione o primeiro acima.</Text>}
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={5}>
        {cartoes.map((c) => {
          const pct = c.limite > 0 ? Math.min(100, (Number(c.limiteUsado) / Number(c.limite)) * 100) : 0;
          const cp = compra[c.id] || {};
          return (
            <Box key={c.id} bg="whiteAlpha.50" border="1px solid" borderColor="whiteAlpha.200" borderRadius="2xl" p={5}>
              <Flex justify="space-between" align="start">
                <Box><Heading size="md">{c.nome}</Heading>
                <Text fontSize="sm" color="whiteAlpha.600">Fecha dia {c.diaFechamento} · vence dia {c.diaVencimento}</Text></Box>
                <IconButton aria-label={`Excluir ${c.nome}`} icon={<DeleteIcon />} variant="ghost" colorScheme="red" onClick={() => excluir(c.id)} />
              </Flex>
              <SimpleGrid columns={2} spacing={3} mt={4}>
                <Box><Text fontSize="sm" color="whiteAlpha.600">Fatura atual</Text><Text fontWeight="bold" fontSize="xl">{fmt(c.faturaAtual)}</Text>
                <Text fontSize="sm" color="whiteAlpha.600">vence {fmtData(c.vencimentoFaturaAtual)}</Text></Box>
                <Box><Text fontSize="sm" color="whiteAlpha.600">Próxima fatura</Text><Text fontWeight="bold" fontSize="xl">{fmt(c.proximaFatura)}</Text></Box>
                <Box><Text fontSize="sm" color="whiteAlpha.600">Limite usado</Text><Text fontWeight="bold">{fmt(c.limiteUsado)}</Text></Box>
                <Box><Text fontSize="sm" color="whiteAlpha.600">Disponível</Text><Text fontWeight="bold" color="green.300">{fmt(c.limiteDisponivel)}</Text></Box>
              </SimpleGrid>
              <Progress value={pct} colorScheme={pct > 80 ? "red" : "purple"} borderRadius="full" mt={3} aria-label="Limite utilizado" />
              <Text fontSize="sm" color="whiteAlpha.600" mt={1}>{pct.toFixed(0)}% de {fmt(c.limite)}</Text>

              <VStack align="stretch" spacing={2} mt={5}>
                <Text fontWeight="bold">Nova compra</Text>
                <Input placeholder="Descrição" value={cp.descricao || ""} onChange={(e) => setC(c.id, "descricao", e.target.value)} />
                <HStack>
                  <Input placeholder="Valor total" inputMode="decimal" value={cp.valorTotal || ""} onChange={(e) => setC(c.id, "valorTotal", e.target.value)} />
                  <Input type="number" min="1" max="48" placeholder="Parcelas" value={cp.parcelas || ""} onChange={(e) => setC(c.id, "parcelas", e.target.value)} maxW="120px" />
                </HStack>
                <HStack>
                  <Input type="date" value={cp.dataCompra || ""} onChange={(e) => setC(c.id, "dataCompra", e.target.value)} />
                  <Select value={cp.categoria || "outros"} onChange={(e) => setC(c.id, "categoria", e.target.value)}>
                    {Object.entries(categoriasSaida).map(([value,cat]) => <option key={value} value={value}>{cat.label}</option>)}
                  </Select>
                </HStack>
                <Button colorScheme="purple" onClick={() => comprar(c.id)}>Lançar compra</Button>
              </VStack>

              {c.parcelasFuturas?.length > 0 && (
                <Box mt={5}><Text fontWeight="bold" mb={2}>Parcelas futuras</Text>
                {c.parcelasFuturas.slice(0, 12).map((p) => (
                  <Flex key={p.id} justify="space-between" py={1} borderBottom="1px solid" borderColor="whiteAlpha.100">
                    <Text fontSize="sm">{p.descricao}</Text>
                    <Text fontSize="sm" color="whiteAlpha.700">{fmtData(p.data)} · {fmt(p.valor)}</Text>
                  </Flex>))}
                </Box>)}
            </Box>
          );
        })}
      </SimpleGrid>
    </Box>
  );
}
