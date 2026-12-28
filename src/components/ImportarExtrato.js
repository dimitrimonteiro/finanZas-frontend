import React,{useState} from "react";
import {Box,Button,Checkbox,HStack,Input,Select,Text,VStack,useToast,Badge} from "@chakra-ui/react";
import axios from "axios";import {API_URL} from "../config";
const catsE=["salario","freelance","investimento","presente","reembolso","outros"];
const catsS=["moradia","alimentacao","transporte","lazer","saude","educacao","assinaturas","outros"];
export default function ImportarExtrato(){
 const [itens,setItens]=useState([]);const [sel,setSel]=useState({});const [loading,setLoading]=useState(false);const toast=useToast();
 const preview=async e=>{const f=e.target.files?.[0];e.target.value="";if(!f)return;
  if(f.size>5*1024*1024){toast({title:"Arquivo até 5 MB",status:"warning",position:"bottom-right"});return;}
  setLoading(true);try{const form=new FormData();form.append("file",f);
   const {data}=await axios.post(`${API_URL}/import/extrato/preview`,form);
   setItens(data.itens||[]);const s={};(data.itens||[]).forEach((i,idx)=>s[idx]=!i.duplicada);setSel(s);
   toast({title:`${data.total} lançamentos encontrados`,description:data.duplicadas?`${data.duplicadas} duplicado(s) desmarcado(s).`:"Revise e confirme.",status:"success",position:"bottom-right"});
  }catch(err){toast({title:"Não consegui ler o arquivo",description:err.response?.data?.erro||err.response?.data?.message||"Envie OFX, PDF, CSV ou Excel (.xlsx) de fatura/extrato.",status:"error",position:"bottom-right"});}
  finally{setLoading(false);}};
 const confirmar=async()=>{const escolhidos=itens.filter((_,i)=>sel[i]);if(!escolhidos.length)return;setLoading(true);
  try{const {data}=await axios.post(`${API_URL}/import/extrato/confirmar`,{itens:escolhidos});
   toast({title:`${data.importadas} importado(s)`,description:data.duplicadasIgnoradas?`${data.duplicadasIgnoradas} duplicado(s) ignorado(s).`:undefined,status:"success",position:"bottom-right"});setItens([]);
  }catch(err){toast({title:"Erro ao importar",description:err.response?.data?.erro||err.response?.data?.message||"Não foi possível importar. Tente novamente.",status:"error",position:"bottom-right"});}finally{setLoading(false);}};
 return <Box p={4} bg="rgba(255,255,255,0.08)" borderRadius="xl">
  <Text color="white" fontWeight="semibold">Importar extrato ou fatura (OFX/PDF/CSV/Excel)</Text>
  <Text fontSize="xs" color="whiteAlpha.700" mb={3}>Nubank, Itaú, BB, Inter, Caixa e outros. Você revisa antes de salvar.</Text>
  <Button as="label" htmlFor="importar-extrato" size="sm" colorScheme="purple" cursor="pointer" isLoading={loading}>Escolher OFX, PDF, CSV ou Excel</Button>
  <Input id="importar-extrato" type="file" accept=".ofx,.pdf,.csv,.xlsx,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" display="none" onChange={preview} aria-label="Arquivo OFX, PDF, CSV ou Excel"/>
  {itens.length>0&&<VStack align="stretch" mt={4} spacing={2} maxH="420px" overflowY="auto">
   {itens.map((i,idx)=><HStack key={idx} align="start" bg="rgba(0,0,0,0.25)" p={3} borderRadius="lg">
    <Checkbox isChecked={!!sel[idx]} onChange={e=>setSel({...sel,[idx]:e.target.checked})} aria-label={`Importar ${i.descricao}`}/>
    <Box flex={1}><Text color="white" fontSize="sm">{i.descricao} {i.duplicada&&<Badge colorScheme="yellow">duplicada</Badge>}</Text>
    <Text fontSize="xs" color="whiteAlpha.700">{i.data} · {i.tipo} · R$ {Number(i.valor).toFixed(2).replace(".",",")}</Text></Box>
    <Select size="sm" maxW="150px" value={i.categoria} aria-label="Categoria" onChange={e=>setItens(itens.map((x,j)=>j===idx?{...x,categoria:e.target.value}:x))}>
     {(i.tipo==="entrada"?catsE:catsS).map(c=><option key={c} value={c}>{c}</option>)}</Select>
   </HStack>)}
   <Button colorScheme="purple" onClick={confirmar} isLoading={loading}>Confirmar importação ({Object.values(sel).filter(Boolean).length})</Button>
  </VStack>}
 </Box>;
}
