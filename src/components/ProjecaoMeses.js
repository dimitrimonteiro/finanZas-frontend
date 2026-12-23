import React, { useEffect, useState } from "react";
import { Badge, Box, Flex, Heading, HStack, Spinner, Table, Tbody, Td, Text, Th, Thead, Tr, VStack } from "@chakra-ui/react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import axios from "axios";
import { API_URL } from "../config";
import { formatCurrency } from "../utils/insights";
import { ProGate } from "./ProGate";

const rotuloMes = (mes) => {
  const [ano, m] = mes.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" })
    .format(new Date(ano, m - 1, 1)).replace(/\.$/, "").replace(" de ", "/");
};

export default function ProjecaoMeses(props) {
  return (
    <ProGate recurso="Projeção dos próximos meses">
      <ProjecaoMesesConteudo {...props} />
    </ProGate>
  );
}

function ProjecaoMesesConteudo({ compacto = false, escopo = "tudo" }) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    setErro(false);
    axios.get(`${API_URL}/insights/projecao`, { params: { meses: 6, escopo } })
      .then(({ data }) => setDados(data)).catch(() => setErro(true));
  }, [escopo]);
  if (erro) return <Text color="whiteAlpha.700" fontSize="sm">Projeção indisponível agora.</Text>;
  if (!dados) return <HStack color="whiteAlpha.700"><Spinner size="sm" /><Text fontSize="sm">Calculando projeção...</Text></HStack>;
  const grafico = dados.meses.map((m) => ({
    mes: rotuloMes(m.mes), Entradas: Number(m.totalEntradas), Saídas: Number(m.totalSaidas),
    "Saldo acumulado": Number(m.saldoAcumulado),
  }));
  return (
    <VStack align="stretch" spacing={4}>
      <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
        <Heading size="md" color="white">Projeção dos próximos meses</Heading>
        <Badge colorScheme="purple" borderRadius="full">inclui recorrências</Badge>
      </Flex>
      <Text color="whiteAlpha.700" fontSize="sm">
        Saldo hoje: {formatCurrency(dados.saldoAtual)}. Meses futuros somam lançamentos já cadastrados e recorrências ativas.
      </Text>
      <Box h={compacto ? "220px" : "300px"}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={grafico}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="mes" stroke="#fff" />
            <YAxis stroke="#fff" tickFormatter={(v) => `R$ ${v}`} width={80} />
            <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ backgroundColor: "rgba(45,45,45,0.95)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 12 }} labelStyle={{ color: "#fff" }} />
            <Legend />
            <Bar dataKey="Entradas" fill="#2fbf71" radius={[6, 6, 0, 0]} />
            <Bar dataKey="Saídas" fill="#7c5cff" radius={[6, 6, 0, 0]} />
            <Line type="monotone" dataKey="Saldo acumulado" stroke="#fff" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </Box>
      <Box overflowX="auto">
        <Table size="sm" color="white">
          <Thead><Tr>
            <Th color="whiteAlpha.700">Mês</Th><Th color="whiteAlpha.700" isNumeric>Entradas</Th>
            <Th color="whiteAlpha.700" isNumeric>Saídas</Th><Th color="whiteAlpha.700" isNumeric>Saldo do mês</Th>
            <Th color="whiteAlpha.700" isNumeric>Acumulado</Th>
          </Tr></Thead>
          <Tbody>
            {dados.meses.map((m) => (
              <Tr key={m.mes}>
                <Td>{rotuloMes(m.mes)} <Badge ml={1} colorScheme={m.tipo === "atual" ? "green" : "purple"}>{m.tipo === "atual" ? "atual" : "projetado"}</Badge></Td>
                <Td isNumeric>{formatCurrency(m.totalEntradas)}</Td>
                <Td isNumeric>{formatCurrency(m.totalSaidas)}</Td>
                <Td isNumeric color={Number(m.saldoMes) < 0 ? "red.300" : "white"}>{formatCurrency(m.saldoMes)}</Td>
                <Td isNumeric fontWeight="bold">{formatCurrency(m.saldoAcumulado)}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Box>
    </VStack>
  );
}
