import { View } from 'react-native';
import { Botao, BotaoDeIcone } from '../botao';
import { espaco } from '../tokens';
import { Linha, Secao, semAcao } from './base';

export function SecaoDeBotoes() {
  return (
    <Secao titulo="Botões">
      {(['principal', 'secundario', 'apagar', 'apagarContorno'] as const).map(
        (variante) => (
          <View key={variante} style={{ gap: espaco.p12 }}>
            <Linha legenda={`${variante}: normal`}>
              <Botao
                rotulo={`Botão ${variante}`}
                variante={variante}
                aoPressionar={semAcao}
              />
            </Linha>
            <Linha legenda={`${variante}: foco`}>
              <Botao
                rotulo={`Botão ${variante}`}
                variante={variante}
                aoPressionar={semAcao}
                demonstracao="foco"
              />
            </Linha>
            <Linha legenda={`${variante}: pressionado`}>
              <Botao
                rotulo={`Botão ${variante}`}
                variante={variante}
                aoPressionar={semAcao}
                demonstracao="pressionado"
              />
            </Linha>
            <Linha legenda={`${variante}: desabilitado`}>
              <Botao
                rotulo={`Botão ${variante}`}
                variante={variante}
                aoPressionar={semAcao}
                desabilitado
              />
            </Linha>
          </View>
        ),
      )}
      <View style={{ gap: espaco.p12 }}>
        <Linha legenda="compacto (44 px): normal">
          <Botao rotulo="Responder" tamanho="compacto" aoPressionar={semAcao} />
        </Linha>
        <Linha legenda="compacto: foco">
          <Botao
            rotulo="Responder"
            tamanho="compacto"
            aoPressionar={semAcao}
            demonstracao="foco"
          />
        </Linha>
        <Linha legenda="compacto: pressionado">
          <Botao
            rotulo="Responder"
            tamanho="compacto"
            aoPressionar={semAcao}
            demonstracao="pressionado"
          />
        </Linha>
        <Linha legenda="compacto: desabilitado">
          <Botao
            rotulo="Responder"
            tamanho="compacto"
            aoPressionar={semAcao}
            desabilitado
          />
        </Linha>
        <Linha legenda="principal: ocupado">
          <Botao rotulo="Guardar" ocupado aoPressionar={semAcao} />
        </Linha>
        <Linha legenda="de contorno com ícone">
          <Botao
            rotulo="Apagar o diário inteiro"
            icone="apagar"
            variante="apagarContorno"
            aoPressionar={semAcao}
          />
        </Linha>
      </View>
    </Secao>
  );
}

export function SecaoDeBotaoDeIcone() {
  return (
    <Secao titulo="Botão só de ícone">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p16 }}>
        <Linha legenda="normal">
          <BotaoDeIcone
            icone="fechar"
            nome="Fechar demonstração"
            aoPressionar={semAcao}
          />
        </Linha>
        <Linha legenda="foco">
          <BotaoDeIcone
            icone="fechar"
            nome="Fechar demonstração com foco"
            aoPressionar={semAcao}
            demonstracao="foco"
          />
        </Linha>
        <Linha legenda="pressionado">
          <BotaoDeIcone
            icone="fechar"
            nome="Fechar demonstração pressionado"
            aoPressionar={semAcao}
            demonstracao="pressionado"
          />
        </Linha>
        <Linha legenda="desabilitado">
          <BotaoDeIcone
            icone="fechar"
            nome="Fechar demonstração desabilitado"
            aoPressionar={semAcao}
            desabilitado
          />
        </Linha>
        <Linha legenda="apagar">
          <BotaoDeIcone
            icone="apagar"
            nome="Apagar demonstração"
            variante="apagar"
            aoPressionar={semAcao}
          />
        </Linha>
        <Linha legenda="apagar: foco">
          <BotaoDeIcone
            icone="apagar"
            nome="Apagar demonstração com foco"
            variante="apagar"
            aoPressionar={semAcao}
            demonstracao="foco"
          />
        </Linha>
      </View>
    </Secao>
  );
}
