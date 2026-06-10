from typing import Any, Optional

from databricks import sql
from databricks.sdk import WorkspaceClient
from backend.config import get_settings


class SQLService:
    def __init__(self):
        self.settings = get_settings()
        self._connection = None

    def _get_connection(self):
        if self._connection is None:
            w = WorkspaceClient()
            host = w.config.host.rstrip("/").replace("https://", "")
            auth_headers = w.config.authenticate()
            token = auth_headers.get("Authorization", "").replace("Bearer ", "")
            self._connection = sql.connect(
                server_hostname=host,
                http_path=f"/sql/1.0/warehouses/{self.settings.warehouse_id}",
                access_token=token,
            )
        return self._connection

    def query(self, sql_text: str, params: Optional[dict] = None) -> list[dict[str, Any]]:
        conn = self._get_connection()
        with conn.cursor() as cursor:
            cursor.execute(sql_text, params or {})
            columns = [col[0] for col in cursor.description]
            return [dict(zip(columns, row)) for row in cursor.fetchall()]

    def gold(self, table: str) -> str:
        s = self.settings
        return f"`{s.catalog}`.`{s.gold_schema}`.`{table}`"

    def silver(self, table: str) -> str:
        s = self.settings
        return f"`{s.catalog}`.`{s.silver_schema}`.`{table}`"


_svc: Optional[SQLService] = None


def get_sql_service() -> SQLService:
    global _svc
    if _svc is None:
        _svc = SQLService()
    return _svc
