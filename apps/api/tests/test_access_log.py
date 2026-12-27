import logging
from collections.abc import Callable

import pytest
from fastapi import FastAPI


def test_code_from_google_is_not_logged(
    load_app: Callable[[], FastAPI], caplog: pytest.LogCaptureFixture
) -> None:
    load_app()
    # The same call as in Uvicorn.
    visit = ("127.0.0.1:1234", "GET", "/callback?code=fake-code", "1.1", 303)
    with caplog.at_level(logging.INFO, "uvicorn.access"):
        logging.getLogger("uvicorn.access").info('%s - "%s %s HTTP/%s" %d', *visit)
    assert caplog.messages == ['127.0.0.1:1234 - "GET /callback HTTP/1.1" 303']
