"""API do Livre Arbítrio.

Nenhum conteúdo de requisição vai para log, resposta de erro ou URL.
Não há middleware que leia o corpo; os erros devolvem mensagem fixa.
"""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from _app.rotas import saude

log = logging.getLogger("livre_arbitrio")

MENSAGENS = {
    400: "Instalação inválida.",
    404: "Não encontrado.",
    405: "Método não permitido.",
}


class ErroInterno:
    """Captura qualquer exceção, responde 500 fixo e não relança.

    Sem isso o ServerErrorMiddleware relança e o servidor registra o
    traceback, com a mensagem original da exceção.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        iniciou = False

        async def enviar(mensagem: Message) -> None:
            nonlocal iniciou
            if mensagem["type"] == "http.response.start":
                iniciou = True
            await send(mensagem)

        try:
            await self.app(scope, receive, enviar)
        except Exception as excecao:
            log.error("Erro interno: %s", type(excecao).__name__)
            if not iniciou:
                resposta = JSONResponse({"erro": "Erro interno."}, status_code=500)
                await resposta(scope, receive, send)


async def entrada_invalida(requisicao: Request, excecao: Exception) -> JSONResponse:
    return JSONResponse({"erro": "Entrada inválida."}, status_code=422)


async def erro_http(requisicao: Request, excecao: Exception) -> JSONResponse:
    # Mensagem fixa por status; nunca excecao.detail nem a URL.
    status = excecao.status_code if isinstance(excecao, HTTPException) else 500
    return JSONResponse({"erro": MENSAGENS.get(status, "Erro.")}, status_code=status)


def criar_app() -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    app.include_router(saude.router, prefix="/api/v1")
    app.add_exception_handler(RequestValidationError, entrada_invalida)
    app.add_exception_handler(HTTPException, erro_http)
    app.add_middleware(ErroInterno)
    return app


app = criar_app()
