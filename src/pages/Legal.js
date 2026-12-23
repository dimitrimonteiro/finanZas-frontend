import React from 'react';
import { Box, Heading, Text, VStack, Link as ChakraLink } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';

const ATUALIZACAO = '22 de dezembro de 2026';
const CONTATO = 'dimitrimonteiro05@gmail.com';
const RESPONSAVEL = 'Dimitri Monteiro';

function Secao({ titulo, children }) {
  return (
    <Box as="section">
      <Heading as="h2" size="md" mt={8} mb={2}>{titulo}</Heading>
      {children}
    </Box>
  );
}

function P({ children }) {
  return <Text color="whiteAlpha.800" lineHeight="1.7" mb={3}>{children}</Text>;
}

function Termos() {
  return (
    <>
      <Secao titulo="1. O serviço">
        <P>O FinanZas é um aplicativo de controle financeiro pessoal que permite registrar entradas, saídas, metas, orçamentos, recorrências e cartões, importar extratos e faturas (OFX/PDF/CSV), exportar dados, compartilhar finanças com outra pessoa e, quando disponível, registrar lançamentos por WhatsApp. O FinanZas não é uma instituição financeira, não movimenta dinheiro e não acessa suas contas bancárias: os dados exibidos são os que você mesmo cadastra ou importa.</P>
      </Secao>
      <Secao titulo="2. Conta">
        <P>Para usar o FinanZas você cria uma conta com e-mail e senha ou com sua conta Google. Você é responsável por manter suas credenciais em sigilo e por tudo o que acontecer na sua conta. Avise imediatamente pelo e-mail {CONTATO} se suspeitar de acesso não autorizado.</P>
      </Secao>
      <Secao titulo="3. Planos e preços">
        <P>O plano Grátis inclui o lançamento e a organização básica das suas finanças. O plano Pro custa R$ 9,90 por mês ou R$ 79,90 por ano e inclui recursos avançados como dashboard customizável, finanças do casal, alertas, importação de extrato/fatura, projeção dos próximos meses e cartões. Nenhum valor é cobrado sem a sua confirmação expressa na contratação. Você pode cancelar a assinatura a qualquer momento; o acesso Pro continua até o fim do período já pago e não há reembolso proporcional, ressalvados os direitos previstos no Código de Defesa do Consumidor, incluindo o direito de arrependimento em até 7 dias da contratação feita fora do estabelecimento comercial.</P>
      </Secao>
      <Secao titulo="4. Seus dados e conteúdo">
        <P>Os lançamentos e demais dados que você cadastra são seus. Você pode exportá-los a qualquer momento em Configurações. Ao usar o serviço, você autoriza o FinanZas a armazenar e processar esses dados apenas para operar o aplicativo, conforme a Política de Privacidade.</P>
      </Secao>
      <Secao titulo="5. Uso aceitável">
        <P>Você concorda em não: tentar acessar contas ou dados de outras pessoas; explorar vulnerabilidades ou sobrecarregar a infraestrutura; usar o serviço para fins ilícitos; ou revender o acesso sem autorização. Contas que violem estas regras podem ser suspensas ou encerradas.</P>
      </Secao>
      <Secao titulo="6. Disponibilidade e limites">
        <P>Trabalhamos para manter o serviço disponível e os dados íntegros, mas o FinanZas é fornecido “como está”, sem garantia de funcionamento ininterrupto. As informações, gráficos e projeções do aplicativo são ferramentas de organização pessoal e não constituem recomendação de investimento, contábil ou fiscal. Na máxima extensão permitida pela lei, o responsável pelo FinanZas não responde por decisões financeiras tomadas com base nos dados cadastrados por você.</P>
      </Secao>
      <Secao titulo="7. Encerramento">
        <P>Você pode encerrar sua conta a qualquer momento solicitando pelo e-mail {CONTATO}. Com o encerramento, seus dados pessoais e lançamentos são apagados, ressalvadas as retenções exigidas por lei.</P>
      </Secao>
      <Secao titulo="8. Alterações">
        <P>Estes termos podem ser atualizados. Mudanças relevantes serão comunicadas no aplicativo ou por e-mail com antecedência razoável; continuar usando o serviço após a vigência significa aceitar a nova versão.</P>
      </Secao>
      <Secao titulo="9. Lei aplicável e foro">
        <P>Estes termos são regidos pela legislação brasileira. Fica eleito o foro de Brasília/DF para dirimir controvérsias, sem prejuízo dos direitos do consumidor de demandar em seu domicílio.</P>
        <P>Responsável: {RESPONSAVEL}. Contato: {CONTATO}.</P>
      </Secao>
    </>
  );
}

function Privacidade() {
  return (
    <>
      <Secao titulo="1. Quem trata seus dados">
        <P>O controlador dos dados pessoais tratados pelo FinanZas é {RESPONSAVEL}, contato {CONTATO}.</P>
      </Secao>
      <Secao titulo="2. Dados que coletamos">
        <P>Dados de conta: nome (se informado), e-mail e credenciais de acesso (a senha é gerenciada pelo provedor de autenticação e não fica visível para nós). Dados financeiros que você cadastra: entradas, saídas, categorias, metas, orçamentos, recorrências, cartões e arquivos que você importar — são dados fornecidos por você; o FinanZas não busca transações nos seus bancos. WhatsApp (se você vincular): número de telefone e o conteúdo das mensagens enviadas ao bot para registrar lançamentos. Dados técnicos: registros de acesso e de erro necessários para segurança e funcionamento, como endereço IP, data/hora e tipo de dispositivo/navegador.</P>
      </Secao>
      <Secao titulo="3. Para que usamos">
        <P>Operar sua conta e o aplicativo; registrar e exibir seus lançamentos; enviar e-mails transacionais (confirmação, recuperação de senha); processar a assinatura Pro; manter a segurança e prevenir abusos; e cumprir obrigações legais. Não vendemos seus dados pessoais e não os usamos para publicidade de terceiros.</P>
      </Secao>
      <Secao titulo="4. Bases legais (LGPD)">
        <P>Tratamos dados com base na execução do contrato (operar o serviço que você contratou), no cumprimento de obrigações legais e, para dados opcionais como o vínculo com WhatsApp, no seu consentimento, que pode ser revogado a qualquer momento.</P>
      </Secao>
      <Secao titulo="5. Com quem compartilhamos">
        <P>Apenas com operadores necessários para o serviço funcionar, sob obrigações de confidencialidade e segurança: autenticação de contas (Firebase Authentication, Google); hospedagem do aplicativo e do servidor (Netlify e Fly.io); banco de dados (Neon); pagamentos da assinatura Pro (Mercado Pago); e WhatsApp, quando você usa o bot (Meta). Alguns desses provedores processam dados fora do Brasil; nesses casos, a transferência internacional observa as salvaguardas previstas na LGPD.</P>
      </Secao>
      <Secao titulo="6. Por quanto tempo guardamos">
        <P>Enquanto sua conta existir. Ao encerrar a conta, apagamos seus dados pessoais e lançamentos, exceto registros que a lei obrigue manter (por exemplo, registros de acesso, nos prazos do Marco Civil da Internet).</P>
      </Secao>
      <Secao titulo="7. Segurança">
        <P>Usamos conexões criptografadas (HTTPS), isolamento dos dados por usuário e boas práticas de desenvolvimento. Nenhum sistema é 100% seguro; se ocorrer um incidente relevante com seus dados, você será comunicado conforme a LGPD.</P>
      </Secao>
      <Secao titulo="8. Seus direitos">
        <P>Você pode, a qualquer momento: acessar e exportar seus dados (em Configurações), corrigir dados incompletos ou desatualizados, excluir a conta e os dados direto em Configurações (a assinatura Pro é cancelada no processo), revogar consentimentos e pedir informações sobre o tratamento. Para exercer qualquer direito, escreva para {CONTATO}. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</P>
      </Secao>
      <Secao titulo="9. Cookies e armazenamento local">
        <P>Usamos apenas armazenamento essencial para manter você conectado e lembrar preferências (como o tema claro/escuro e o layout do dashboard). Não usamos cookies de publicidade.</P>
      </Secao>
      <Secao titulo="10. Crianças e adolescentes">
        <P>O FinanZas é destinado a maiores de 18 anos.</P>
      </Secao>
      <Secao titulo="11. Alterações">
        <P>Esta política pode ser atualizada; mudanças relevantes serão comunicadas no aplicativo ou por e-mail. A versão vigente é sempre a publicada nesta página.</P>
      </Secao>
    </>
  );
}

export default function Legal({ tipo }) {
  const ehTermos = tipo === 'termos';
  return (
    <Box bg="#0B0B0F" color="white" minH="100vh" px={5} py={10}>
      <Box maxW="760px" mx="auto">
        <ChakraLink as={RouterLink} to="/" display="inline-flex" alignItems="center" gap={2} mb={8} _hover={{ textDecoration: 'none' }}>
          <img src="/finanzas_icon.svg" alt="" width="28" height="28" />
          <Text fontWeight="bold">FinanZas</Text>
        </ChakraLink>
        <Heading as="h1" size="xl">{ehTermos ? 'Termos de Uso' : 'Política de Privacidade'}</Heading>
        <Text color="whiteAlpha.600" mt={2}>Última atualização: {ATUALIZACAO}</Text>
        <VStack align="stretch" spacing={0}>
          {ehTermos ? <Termos /> : <Privacidade />}
        </VStack>
        <Text color="whiteAlpha.600" fontSize="sm" mt={10}>
          Veja também:{' '}
          <ChakraLink as={RouterLink} to={ehTermos ? '/privacidade' : '/termos'} color="purple.300">
            {ehTermos ? 'Política de Privacidade' : 'Termos de Uso'}
          </ChakraLink>
        </Text>
      </Box>
    </Box>
  );
}
