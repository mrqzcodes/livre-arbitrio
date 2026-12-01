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
    n: int


def montar():
    app = criar_app()

    @app.post("/teste/corpo")
    def corpo(c: Corpo) -> dict[str, int]:
        return {"n": c.n}

    @app.get("/teste/instalacao")
    def rota_instalacao(i: str = Depends(instalacao)) -> dict[str, str]:
        return {"i": i}

    @app.get("/teste/explode")
    def explode() -> None:
        raise RuntimeError(SEGREDO)

    return app


@pytest.fixture
def cliente():
    return TestClient(montar())


def test_saude_sem_cabecalho(cliente):
    r = cliente.get("/api/v1/saude")
    assert r.status_code == 200
    assert r.json() == {"ok": True}


@pytest.mark.parametrize("maiuscula", [False, True])
def test_instalacao_valida(cliente, maiuscula):
    u = str(uuid4())
    r = cliente.get("/teste/instalacao", headers={"X-Instalacao": u.upper() if maiuscula else u})
    assert r.status_code == 200
    assert r.json() == {"i": u}


def _u():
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
        _u().replace("-", ""),
        "{" + _u() + "}",
        _u() + "x",
        "urn:uuid:" + _u(),
        " " + _u(),
        _u() + " ",
    ],
)
def test_instalacao_ausente_ou_invalida(cliente, valor):
    h = {} if valor is None else {"X-Instalacao": valor}
    r = cliente.get("/teste/instalacao", headers=h)
    assert r.status_code == 400
    assert r.json() == {"erro": "Instalação inválida."}
    assert SEGREDO not in r.text


def test_instalacao_com_digitos_unicode(cliente):
    # Cabeçalho em bytes latin-1 com dígitos fora de ASCII: UUID() os aceitaria.
    valor = "١٢٣٤٥٦٧٨-١٢٣٤-٤٢٣٤-a234-123456789abc".encode("utf-8")
    r = cliente.get("/teste/instalacao", headers={"X-Instalacao": valor})
    assert r.status_code == 400
    assert r.json() == {"erro": "Instalação inválida."}


def test_422_sem_eco_da_entrada(cliente, caplog):
    caplog.set_level(logging.DEBUG)
    r = cliente.post("/teste/corpo", json={"n": SEGREDO})
    assert r.status_code == 422
    assert r.json() == {"erro": "Entrada inválida."}
    assert SEGREDO not in r.text
    assert SEGREDO not in caplog.text


def test_500_fixo_sem_relancar_nem_logar_mensagem(caplog):
    # raise_server_exceptions=True: se a exceção vazasse, o get lançaria.
    cliente = TestClient(montar(), raise_server_exceptions=True)
    caplog.set_level(logging.DEBUG)
    r = cliente.request("GET", "/teste/explode", headers={"X-Instalacao": SEGREDO}, content=SEGREDO)
    assert r.status_code == 500
    assert r.json() == {"erro": "Erro interno."}
    assert SEGREDO not in r.text
    assert SEGREDO not in caplog.text
    assert "RuntimeError" in caplog.text
    assert not [x for x in caplog.records if x.name.startswith("uvicorn") or x.exc_info]


def test_404_e_405_fixos(cliente):
    r = cliente.get("/api/v1/" + SEGREDO)
    assert r.status_code == 404
    assert r.json() == {"erro": "Não encontrado."}
    r = cliente.post("/api/v1/saude", content=SEGREDO)
    assert r.status_code == 405
    assert r.json() == {"erro": "Método não permitido."}


def test_sem_log_do_corpo(cliente, caplog):
    caplog.set_level(logging.DEBUG)
    cliente.post("/teste/corpo", content=SEGREDO, headers={"content-type": "application/json"})
    cliente.post("/teste/corpo", json={"n": 1, "extra": SEGREDO})
    assert SEGREDO not in caplog.text


@pytest.mark.parametrize("p", ["/docs", "/redoc", "/openapi.json"])
def test_sem_docs_nem_openapi(cliente, p):
    assert cliente.get(p).status_code == 404
