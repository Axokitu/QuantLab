# Architecture overview

QuantLab is split into four responsibilities:

1. **Frontend** — presentation, navigation, visualization, and user interactions.
2. **API** — HTTP boundary, request validation, and orchestration.
3. **Quant engine** — deterministic mathematical functions with no dependency on FastAPI or React.
4. **Data layer** — market-data providers, validation, normalization, and persistence.

## Dependency direction

The frontend calls the API. API routes call application services. Services call quant modules and data interfaces. Quant modules must not import API, database, or UI code.

## Initial milestone

The first milestone only provides:
- API health endpoint.
- Dashboard summary endpoint with explicitly illustrative values.
- React dashboard shell.
- Frontend API connectivity indicator.

No live data provider, database, trading integration, or investment recommendation is included yet.
