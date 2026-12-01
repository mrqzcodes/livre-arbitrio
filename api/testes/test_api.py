import logging
from uuid import uuid4

from fastapi import Depends
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.instalacao import instalacao
from app.main import app

SEGREDO = "TEXTO-FICTICIO-SEGREDO-123"


class Corpo(BaseModel):
    n: int


@app.post("/teste/corpo")
def corpo(c: Corpo) -> dict[str, int]:
    return {"n": c.n}


@app.get("/teste/instalacao")
def rota_instalacao(i: str = Depends(instalacao)) -> dict[str, str]:
    return {"i": i}


@app.get("/teste/explode")
def explode() -> None:
    raise RuntimeError(SEGREDO)


cliente = TestClient(app, raise_server_exceptions=False)


def test_saude_sem_cabecalho():
    r = cliente.get("/api/v1/saude")
    assert r.status_code == 200
    assert r.json() == {"ok": True}


def test_instalacao_valida():
    u = str(uuid4())
    r = cliente.get("/teste/instalacao", headers={"X-Instalacao": u})
    assert r.status_code == 200
    assert r.json() == {"i": u}


def test_instalacao_ausente_ou_invalida():
    invalidos = [
        None,
        "",
        "abc",
        SEGREDO,
        "00000000-0000-0000-0000-000000000000",
        "12345678-1234-1234-8234-123456789abc",
        str(uuid4()).replace("-", ""),
        "{" + str(uuid4()) + "}",
        str(uuid4()) + "x",
    ]
    for v in invalidos:
        h = {} if v is None else {"X-Instalacao": v}
        r = cliente.get("/teste/instalacao", headers=h)
        assert r.status_code == 400, v
        assert SEGREDO not in r.text


def test_422_sem_eco_da_entrada(caplog):
    caplog.set_level(logging.DEBUG)
    r = cliente.post("/teste/corpo", json={"n": SEGREDO})
    assert r.status_code == 422
    assert SEGREDO not in r.text
    assert "input" not in r.text
    assert SEGREDO not in caplog.text


def test_500_generico_sem_eco(caplog):
    caplog.set_level(logging.DEBUG)
    r = cliente.get("/teste/explode", headers={"X-Instalacao": SEGREDO})
    assert r.status_code == 500
    assert r.json() == {"erro": "Erro interno."}
    assert SEGREDO not in r.text


def test_sem_log_do_corpo(caplog):
    caplog.set_level(logging.DEBUG)
    cliente.post("/teste/corpo", content=SEGREDO, headers={"content-type": "application/json"})
    cliente.post("/teste/corpo", json={"n": 1, "extra": SEGREDO})
    assert SEGREDO not in caplog.text


def test_sem_docs_nem_openapi():
    for p in ("/docs", "/redoc", "/openapi.json"):
        assert cliente.get(p).status_code == 404
