# petak.in REST API Contracts

Base URL: `/api/v1`

Versi 1.1 · 22 Desember 2026 · Acuan: PRD v2.0 · Susunan dokumen mengikuti API Contracts BogorSehat

Dokumen ini mengatur backend FastAPI dan format data yang dipakai frontend. Login dan logout ditangani Clerk.

## Konvensi

- Format request dan response: `application/json`, field `snake_case`. Endpoint agen membalas `text/event-stream`.
- Endpoint terproteksi mewajibkan `Authorization: Bearer <Clerk session token>`.
- Response sukses berisi objeknya langsung, tanpa bungkus `data`.
- Kegagalan validasi: HTTP 422.
- Token tidak ada atau tidak valid: HTTP 401.
- Farm tidak ada atau milik user lain: HTTP 404.
- Semua kegagalan memakai objek `error` (lihat bagian Error).
- Waktu memakai ISO 8601 UTC.
- Tidak ada angka finansial di response mana pun, termasuk teks agen.
- CORS hanya untuk origin frontend.

## Keputusan dan asumsi

- Diputuskan: 1 komoditas utama + alternatif per zona; state What-If di frontend; Decision Brief dibuat di frontend; auth memakai Clerk.
- Asumsi: streaming memakai SSE; frontend tidak membaca Supabase langsung; cuaca berasal dari data seeded; Quick Prompts ditulis di frontend.

## Sistem

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| GET | `/health` | Public | Cek layanan |

```json
{ "status": "ok" }
```

## Lahan dan zona

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| GET | `/farms` | Token | Daftar lahan milik user |
| GET | `/farms/{farm_id}` | Token | Detail lahan, zona, heightmap |

Tidak ada pagination karena data MVP sedikit.

### Objek daftar lahan

```json
{ "farms": [{ "id": "farm_demo_01", "name": "Lahan Demo", "location": "Bogor" }] }
```

### Objek detail lahan

Contoh hanya memuat satu zona; response asli berisi 3–4.

```json
{
  "id": "farm_demo_01",
  "name": "Lahan Demo",
  "location": "Bogor",
  "heightmap_url": "https://example.com/heightmap.png",
  "zones": [
    {
      "zone_code": "Z-A",
      "elevation_avg": 412.5,
      "moisture_level": "sedang",
      "drainage_score": 72,
      "coordinates": [[0.0, 0.0], [0.5, 0.0], [0.5, 0.5], [0.0, 0.5]]
    }
  ]
}
```

- `heightmap_url`: PNG grayscale.
- `elevation_avg`: meter di atas permukaan laut.
- `moisture_level`: `rendah`, `sedang`, atau `tinggi`.
- `drainage_score`: 0–100, makin tinggi makin baik.
- `coordinates`: poligon `[x, z]`, dinormalisasi 0–1 terhadap heightmap.

## Agen AI

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| POST | `/farms/{farm_id}/analyze` | Token | Analyze & Plan |
| POST | `/farms/{farm_id}/what-if` | Token | Simulasi What-If |

### Format stream

Frontend memakai `fetch` dengan `ReadableStream`, karena `EventSource` tidak bisa mengirim `POST` atau header `Authorization`.

| Event | Isi `data` | Jumlah |
| --- | --- | --- |
| `step` | `{ "index": 1, "message": "..." }` | 0 atau lebih |
| `result` | `SceneResponse` (analyze) atau `ScenePatch` (what-if) | 1 bila sukses |
| `error` | Objek error | 1 bila gagal |

### Body analyze

```json
{}
```

### Body what-if

`scene` adalah `SceneState` aktif, di sini dipersingkat.

```text
{
  "message": "Ubah Zona B menjadi Cabai Rawit",
  "selected_zone_id": "Z-B",
  "scene": { ... }
}
```

- `message`: wajib, 3–500 karakter.
- `selected_zone_id`: opsional.
- `scene`: wajib.

### Contoh hasil what-if (`ScenePatch`)

```json
{
  "base_revision": 1,
  "reasoning_steps": ["Mengevaluasi cabai rawit di Z-B"],
  "summary": "Z-B diubah menjadi cabai rawit dengan risiko drainase.",
  "assumptions": ["Z-B ditanami cabai rawit"],
  "zones": [
    {
      "zone_id": "Z-B",
      "crop": "cabai_rawit",
      "color_hex": "#DC2626",
      "market_trend": "naik",
      "demand_level": "tinggi",
      "suitability_score": 64,
      "risk_score": 58,
      "reasoning": "Permintaan tinggi, tetapi drainase zona ini terbatas.",
      "warning_pin": {
        "severity": "medium",
        "title": "Drainase",
        "message": "Genangan dapat meningkatkan risiko penyakit akar."
      },
      "alternatives": [
        {
          "crop": "jagung",
          "market_trend": "stabil",
          "demand_level": "sedang",
          "suitability_score": 81,
          "risk_score": 28,
          "reasoning": "Lebih sesuai dengan kondisi fisik zona."
        },
        {
          "crop": "tomat",
          "market_trend": "turun",
          "demand_level": "sedang",
          "suitability_score": 57,
          "risk_score": 63,
          "reasoning": "Tren harga melemah."
        }
      ]
    }
  ]
}
```

### Aturan state di frontend

1. **Menerapkan patch:** bila `base_revision` sama dengan `revision` aktif, ganti zona berdasarkan `zone_id`, ganti `summary` dan `assumptions`, lalu naikkan `revision` 1. Bila tidak sama, buang patch.
2. **Memilih alternatif:** dilakukan di frontend tanpa API. Tukar opsi terpilih dengan komoditas utama, sesuaikan `color_hex`, lalu naikkan `revision`. Zona `kosong` wajib punya 3 alternatif, sehingga setelah satu dipilih masih tersisa 2.
3. **Reset:** kembali ke hasil `analyze` terakhir yang disimpan di memori.
4. **Data master:** tidak ada endpoint yang menulis ke Supabase.

Backend memvalidasi `scene` dari client, tetapi data fisik zona dan skor selalu dibaca atau dihitung ulang di server.

## Skema data

Pydantic di backend menjadi acuan; tipe TypeScript mengikutinya. `color_hex` diisi backend dari `CROP_COLORS`.

```python
from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

CropType = Literal["cabai_rawit", "padi", "jagung", "tomat", "kosong"]
PlantedCrop = Literal["cabai_rawit", "padi", "jagung", "tomat"]
ZoneId = Literal["Z-A", "Z-B", "Z-C", "Z-D"]
Trend = Literal["naik", "stabil", "turun"]
Level = Literal["rendah", "sedang", "tinggi"]

CROP_COLORS = {
    "cabai_rawit": "#DC2626",
    "padi": "#65A30D",
    "jagung": "#EAB308",
    "tomat": "#F97316",
    "kosong": "#6B7280",
}


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class WarningPin(Strict):
    severity: Literal["low", "medium", "high"]
    title: str = Field(..., max_length=60)
    message: str = Field(..., max_length=240)


class CropOption(Strict):
    crop: PlantedCrop
    market_trend: Trend
    demand_level: Level
    suitability_score: int = Field(..., ge=0, le=100)
    risk_score: int = Field(..., ge=0, le=100)
    reasoning: str
    warning_pin: Optional[WarningPin] = None


class ZoneState(Strict):
    zone_id: ZoneId
    crop: CropType
    color_hex: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$")
    market_trend: Optional[Trend] = None
    demand_level: Optional[Level] = None
    suitability_score: Optional[int] = Field(None, ge=0, le=100)
    risk_score: Optional[int] = Field(None, ge=0, le=100)
    reasoning: str
    warning_pin: Optional[WarningPin] = None
    alternatives: List[CropOption] = Field(..., min_length=2, max_length=3)

    @model_validator(mode="after")
    def check_consistency(self):
        metrics = [self.market_trend, self.demand_level,
                   self.suitability_score, self.risk_score]
        if self.crop == "kosong":
            if len(self.alternatives) != 3:
                raise ValueError("zona kosong: wajib 3 alternatif")
            if any(m is not None for m in metrics):
                raise ValueError("zona kosong: metrik harus null")
        elif any(m is None for m in metrics):
            raise ValueError("zona terisi: metrik wajib ada")
        crops = [a.crop for a in self.alternatives]
        if len(set(crops)) != len(crops) or self.crop in crops:
            raise ValueError("alternatif harus unik dan beda dari utama")
        if self.color_hex.upper() != CROP_COLORS[self.crop]:
            raise ValueError("warna tidak sesuai komoditas")
        return self


class SceneState(Strict):
    farm_id: str
    revision: int = Field(..., ge=1)
    data_label: Literal["Skenario Validasi/Simulasi"]
    generated_at: datetime
    summary: str
    assumptions: List[str]  # kondisi What-If yang sedang aktif
    zones: List[ZoneState] = Field(..., min_length=3, max_length=4)

    @model_validator(mode="after")
    def unique_zones(self):
        if len({z.zone_id for z in self.zones}) != len(self.zones):
            raise ValueError("zone_id duplikat")
        return self


class SceneResponse(Strict):
    reasoning_steps: List[str]
    scene: SceneState


class ScenePatch(Strict):
    base_revision: int = Field(..., ge=1)
    reasoning_steps: List[str]
    summary: str
    assumptions: List[str]  # daftar lengkap, menggantikan yang lama
    zones: List[ZoneState]  # hanya zona yang berubah, objek utuh

    @model_validator(mode="after")
    def unique_zones(self):
        if len({z.zone_id for z in self.zones}) != len(self.zones):
            raise ValueError("zone_id duplikat")
        return self


class AnalyzeRequest(Strict):
    pass


class WhatIfRequest(Strict):
    message: str = Field(..., min_length=3, max_length=500)
    selected_zone_id: Optional[ZoneId] = None
    scene: SceneState
```

## Error

```json
{
  "error": {
    "code": "OFF_TOPIC",
    "message": "Pertanyaan di luar topik agribisnis.",
    "retryable": false,
    "request_id": "req_123"
  }
}
```

| HTTP | Code | Kapan | Aksi frontend |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | Token tidak ada atau kedaluwarsa | Arahkan ke login |
| 404 | `FARM_NOT_FOUND` | Farm tidak ada atau bukan milik user | Tampilkan pesan |
| 422 | `VALIDATION_ERROR` | Body tidak sesuai skema, atau `farm_id` beda dengan `scene.farm_id` | Tampilkan pesan |
| 422 | `OFF_TOPIC` | Ditolak guardrail sebelum LLM dipanggil | Tampilkan di chat |
| 429 | `RATE_LIMITED` | Terlalu banyak request | Coba lagi nanti |
| 502 | `AGENT_FAILED` | LLM atau tool gagal | Retry atau fallback |
| 502 | `INVALID_AGENT_OUTPUT` | Output tidak lolos validasi | Retry atau fallback |
| 504 | `AGENT_TIMEOUT` | Lewat 10 detik | Retry atau fallback |

Jika stream sudah terbuka, kegagalan dikirim sebagai event `error` dengan objek yang sama. Target normal tetap 5–8 detik (NFR-02); batas 10 detik adalah usulan.

## Cakupan kebutuhan fungsional

| FR | Cakupan API |
| --- | --- |
| FR-01 | Verifikasi token Clerk di semua endpoint terproteksi |
| FR-02 | `GET /farms`, `GET /farms/{farm_id}` |
| FR-03 | Field elevasi, kelembapan, drainase di detail lahan |
| FR-04, FR-05 | `POST /farms/{farm_id}/analyze` |
| FR-06 | Data `SceneState` di frontend |
| FR-07 | `POST /farms/{farm_id}/what-if` |
| FR-08 | Dibuat di frontend dari `SceneState` |

## Catatan implementasi

- Fallback demo di frontend berbentuk `SceneResponse` dan `ScenePatch`; sesuaikan `base_revision` saat diterapkan.
- Skor kesesuaian dan risiko dihitung kode Python; LLM hanya menulis narasi. Rumus belum ditentukan.
- PRD belum punya tabel cuaca. Usulan: `weather_scenarios` (`id`, `farm_id`, `period`, `rainfall_level`, `notes`).
