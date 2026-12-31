// js/api.js

const API_BASE_URL = "http://127.0.0.1:8000";

function getApiError(data, status, fallback) {
    return {
        message: typeof data?.message === 'string' ? data.message
            : typeof data?.detail === 'string' ? data.detail
                : fallback + ` (HTTP ${status}).`
    };
}

async function analyzeLocation(lat, lon) {
    try {
        const response = await fetch(`${API_BASE_URL}/analyze-location`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ latitude: lat, longitude: lon }),
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            // Preserve the documented API message and handle framework errors.
            return {
                success: false,
                error: getApiError(data, response.status, "Analysis request failed")
            };
        }

        if (!data) {
            return { success: false, error: { message: "Analysis server returned an invalid response." } };
        }
        return { success: true, data: data };

    } catch (error) {
        console.error("API Error:", error);
        return {
            success: false,
            error: { message: "Failed to connect to analysis server." }
        };
    }
}

async function fetchInfrastructureContext(lat, lon) {
    try {
        const response = await fetch(`${API_BASE_URL}/infrastructure-context?lat=${lat}&lon=${lon}`);
        const data = await response.json().catch(() => null);

        if (!response.ok || !data) {
            return {
                success: false,
                error: getApiError(data, response.status, "Infrastructure context unavailable")
            };
        }

        return {
            success: true,
            data: data
        };
    } catch (e) {
        console.error("Infra API Error", e);
        return { success: false, error: { message: "Failed to connect to infrastructure context server." } };
    }
}
