import logging


def hide_query_strings() -> None:
    """Leave the end of an address, after `?`, out of the server's log: Google puts a code there."""
    logging.getLogger("uvicorn.access").addFilter(_hide_query_string)


def _hide_query_string(record: logging.LogRecord) -> bool:
    # Uvicorn logs the visitor, the method, the address, the HTTP version and the status.
    if isinstance(record.args, tuple):
        record.args = tuple(
            value.partition("?")[0] if isinstance(value, str) else value for value in record.args
        )
    return True
