import logging
from uuid import uuid4

import pytest
from fastapi import Depends
from fastapi.testclient import TestClient
from pydantic import BaseModel

from _app.instalacao import instalacao
from _app.main import criar_app

SEGREDO = "TEXTO-FICTICIO-SEGREDO-123"


class Corpo(BaseModel):
    numero: int


def montar():
    app = criar_app()

    @app.post("/teste/corpo")
    def corpo(corpo_recebido: Corpo) -> dict[str, int]:
        return {"numero": corpo_recebido.numero}

    @app.get("/teste/instalacao")
    def rota_instalacao(instalacao_recebida: str = Depends(instalacao)) -> dict[str, str]:
        return {"instalacao": instalacao_recebida}

    @app.get("/teste/explode")
    def explode() -> None:
        raise RuntimeError(SEGREDO)

    return app


@pytest.fixture
def cliente():
    return TestClient(montar())


def test_saude_sem_cabecalho(cliente):
    resposta = cliente.get("/api/v1/saude")
    assert resposta.status_code == 200
    assert resposta.json() == {"ok": True}


@pytest.mark.parametrize("maiuscula", [False, True])
def test_instalacao_valida(cliente, maiuscula):
    identificador = str(uuid4())
    resposta = cliente.get(
        "/teste/instalacao",
        headers={"X-Instalacao": identificador.upper() if maiuscula else identificador},
    )
    assert resposta.status_code == 200
    assert resposta.json() == {"instalacao": identificador}


def _identificador_novo():
    return str(uuid4())


@pytest.mark.parametrize(
    "valor",
    [
        None,
        "",
        "abc",
        SEGREDO,
        "00000000-0000-0000-0000-000000000000",
        "12345678-1234-1234-8234-123456789abc",
        _identificador_novo().replace("-", ""),
        "{" + _identificador_novo() + "}",
        _identificador_novo() + "x",
        "urn:uuid:" + _identificador_novo(),
        " " + _identificador_novo(),
        _identificador_novo() + " ",
    ],
)
def test_instalacao_ausente_ou_invalida(cliente, valor):
    cabecalhos = {} if valor is None else {"X-Instalacao": valor}
    resposta = cliente.get("/teste/instalacao", headers=cabecalhos)
    assert resposta.status_code == 400
    assert resposta.json() == {"erro": "Instalação inválida."}
    assert SEGREDO not in resposta.text


def test_instalacao_com_digitos_unicode(cliente):
    # Cabeçalho em bytes latin-1 com dígitos fora de ASCII: UUID() os aceitaria.
    valor = "١٢٣٤٥٦٧٨-١٢٣٤-٤٢٣٤-a234-123456789abc".encode("utf-8")
    resposta = cliente.get("/teste/instalacao", headers={"X-Instalacao": valor})
    assert resposta.status_code == 400
    assert resposta.json() == {"erro": "Instalação inválida."}


def test_422_sem_eco_da_entrada(cliente, caplog):
    caplog.set_level(logging.DEBUG)
    resposta = cliente.post("/teste/corpo", json={"numero": SEGREDO})
    assert resposta.status_code == 422
    assert resposta.json() == {"erro": "Entrada inválida."}
    assert SEGREDO not in resposta.text
    assert SEGREDO not in caplog.text


def test_500_fixo_sem_relancar_nem_logar_mensagem(caplog):
    # raise_server_exceptions=True: se a exceção vazasse, o get lançaria.
    cliente = TestClient(montar(), raise_server_exceptions=True)
    caplog.set_level(logging.DEBUG)
    resposta = cliente.request(
        "GET", "/teste/explode", headers={"X-Instalacao": SEGREDO}, content=SEGREDO
    )
    assert resposta.status_code == 500
    assert resposta.json() == {"erro": "Erro interno."}
    assert SEGREDO not in resposta.text
    assert SEGREDO not in caplog.text
    assert "RuntimeError" in caplog.text
    assert not [registro for registro in caplog.records if registro.name.startswith("uvicorn") or registro.exc_info]


def test_404_e_405_fixos(cliente):
    resposta = cliente.get("/api/v1/" + SEGREDO)
    assert resposta.status_code == 404
    assert resposta.json() == {"erro": "Não encontrado."}
    resposta = cliente.post("/api/v1/saude", content=SEGREDO)
    assert resposta.status_code == 405
    assert resposta.json() == {"erro": "Método não permitido."}


def test_sem_log_do_corpo(cliente, caplog):
    caplog.set_level(logging.DEBUG)
    cliente.post("/teste/corpo", content=SEGREDO, headers={"content-type": "application/json"})
    cliente.post("/teste/corpo", json={"numero": 1, "extra": SEGREDO})
    assert SEGREDO not in caplog.text


@pytest.mark.parametrize("caminho", ["/docs", "/redoc", "/openapi.json"])
def test_sem_docs_nem_openapi(cliente, caminho):
    assert cliente.get(caminho).status_code == 404
