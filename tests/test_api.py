import unittest

from fastapi.testclient import TestClient

from backend.app import app


class LocationApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client_context = TestClient(app, raise_server_exceptions=False)
        cls.client = cls.client_context.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.client_context.__exit__(None, None, None)

    def test_supported_location_returns_demo_analysis(self):
        response = self.client.post(
            "/analyze-location", json={"latitude": 9.93, "longitude": 76.30}
        )
        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(data["location"]["latitude"], 9.93)
        self.assertEqual(data["location"]["longitude"], 76.30)
        self.assertIsInstance(data["risk_tags"], list)
        self.assertIn("demo", data["data_provenance"].lower())

    def test_supported_infrastructure_returns_demo_context(self):
        response = self.client.get("/infrastructure-context", params={"lat": 9.93, "lon": 76.30})
        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertIn("network", data)
        self.assertIn("overall_assessment", data)
        self.assertIn("demo", data["data_provenance"].lower())

    def test_out_of_area_analysis_is_a_structured_error_not_500(self):
        response = self.client.post(
            "/analyze-location", json={"latitude": 12.97, "longitude": 77.59}
        )
        self.assertEqual(response.status_code, 400, response.text)
        result = response.json()
        self.assertEqual(result["status"], "out_of_service_area")
        self.assertTrue(result["message"])
        self.assertTrue(result["supported_region_info"])

    def test_out_of_area_infrastructure_is_rejected_not_a_normal_assessment(self):
        response = self.client.get("/infrastructure-context", params={"lat": 12.97, "lon": 77.59})
        self.assertEqual(response.status_code, 400, response.text)
        result = response.json()
        self.assertEqual(result["status"], "out_of_service_area")
        self.assertNotIn("overall_assessment", result)

    def test_invalid_coordinate_ranges_return_structured_error(self):
        responses = [
            self.client.post("/analyze-location", json={"latitude": 91, "longitude": 76}),
            self.client.get("/infrastructure-context", params={"lat": 9.93, "lon": 181}),
        ]
        for response in responses:
            with self.subTest(response=response):
                self.assertEqual(response.status_code, 400, response.text)
                self.assertEqual(response.json()["status"], "invalid_coordinates")
                self.assertTrue(response.json()["message"])

    def test_invalid_payload_returns_422(self):
        response = self.client.post("/analyze-location", json={"latitude": "bad"})
        self.assertEqual(response.status_code, 422, response.text)


if __name__ == "__main__":
    unittest.main()
