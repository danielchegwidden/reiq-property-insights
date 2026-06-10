import os
from dataclasses import dataclass, field


@dataclass
class Settings:
    catalog: str = field(default_factory=lambda: os.environ.get("CATALOG", "reiq_demo_catalog"))
    schema: str = field(default_factory=lambda: os.environ.get("SCHEMA", "reiq_property_insights"))
    warehouse_id: str = field(default_factory=lambda: os.environ.get("WAREHOUSE_ID", ""))
    lakebase_host: str = field(default_factory=lambda: os.environ.get("LAKEBASE_HOST", ""))
    lakebase_database: str = field(default_factory=lambda: os.environ.get("LAKEBASE_DATABASE", "reiq_app"))
    lakebase_port: int = 5432

    @property
    def bronze_schema(self) -> str:
        return f"{self.schema}_bronze"

    @property
    def silver_schema(self) -> str:
        return f"{self.schema}_silver"

    @property
    def gold_schema(self) -> str:
        return f"{self.schema}_gold"


_settings: Settings | None = None


def get_settings() -> Settings:
    global _settings
    if _settings is None:
        # Load .env for local development (not in deployed Databricks Apps)
        if not os.environ.get("DATABRICKS_RUNTIME_VERSION"):
            _load_dotenv()
        _settings = Settings()
    return _settings


def _load_dotenv() -> None:
    """Minimal .env loader — avoids a hard dependency on python-dotenv."""
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    env_path = os.path.abspath(env_path)
    if not os.path.exists(env_path):
        return
    with open(env_path) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value
