# T4 QA Readiness and Isolation Report

- **Target Environment:** `QA` (`config/env/qa.json`)
- **Production Environment (PROHIBITED):** `PROD` (`config/env/prod.json`)

## 1. Positive Proof of `QA` vs. `PROD` Isolation

| Resource | `QA` (`config/env/qa.json`) | `PROD` (`config/env/prod.json`) | Isolated? |
| :--- | :--- | :--- | :--- |
| **Drive Root Folder** | `10FfLsJQabzPqkI4ujmtE-eFsaCcmFfCR` (`MGSA_Pickup_Events_QA`) | `1eyawX5T-Mwars7sUM2n_UU46RdsIjh2A` (`MGSA_Pickup_Events`) | **YES** |
| **Pickup Master Sheet** | `1jq_08WE3XJN0Lq9wmdxLdD7bVq_FqOjiDvhTpvCxK88` | `1sNBise4J98JUH1OcvALYvk5XxravFw7v6yjWEyiFVrA` | **YES** |
| **Player DB Sheet** | `115qXFj69qrKgzi1nRwQ8g0e_Hrl0jvSndX7-2GdwKJE` | `1vpuK1hzmQdFj9cvtrbq8RCg1guGcYd8K_8XTp9ARg2c` | **YES** |
| **Profile Survey Form** | `13rncgC5S2sEsp-uoFfwuhPHokGHw2ghibcDlZgF7_bc` | `1N2gIbvUP0V1TIAtxA3HP1W252asKebqr82Kp8f38vCA` | **YES** |
| **Apps Script ID** | `1iLxroKrIHEE-2DatJAomStrBTXxXrBj0pIzDVTIYKPK5RxqoSj-Acrxy` | `1U4oQAhU_244l6hYGE5AxorJVijMKWwrb0x2nrAVZr9Wh1maTcbS54wCx` | **YES** |
| **Web App `/exec` URL** | `.../AKfycbwazqUn5LHYmfRwhQRTUIg7dZn86qH7jw1WpqDSpCon3U6pbnvCQBfsBvpVVtQaQ4aL/exec` | `.../AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec` | **YES** |

## 2. Hardcoded Runtime Safety Guards in `tests/e2e/qa_e2e.spec.js`
1. **Pre-Flight URL Check:** Reads `config/env/prod.json` and throws an immediate fatal error if `TARGET_URL` equals or contains the `PROD` deployment ID or `PROD` script ID.
2. **UI `#envBadge` Check:** Asserts `#envBadge` is visible and equals `qa` (or `dev`) before running any mutation.
3. **Synthetic Data & Cleanup:** Uses synthetic `@example.test` emails and cleans up test registrations via Cancel / Admin Drop at test teardown.

## 3. Safe-to-Test Decision
- **`SAFE_TO_IMPLEMENT_AND_TEST_QA`** (never targets `PROD`).
