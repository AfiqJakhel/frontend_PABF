"""Playwright end-to-end scenarios for the SIMAS frontend."""

import json
import os
import unittest
from datetime import date, datetime, timedelta
from urllib.parse import urlparse

from playwright.sync_api import Browser, Page, Playwright, sync_playwright


BASE_URL = os.environ.get("PLAYWRIGHT_BASE_URL", "http://localhost:3000")
TODAY = date.today()
NOW = datetime.now().astimezone()


def api_response(success=True, data=None, message="OK"):
    return {"success": success, "data": data, "message": message}


class SimasPlaywrightScenarios(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright: Playwright = sync_playwright().start()
        cls.browser: Browser = cls.playwright.chromium.launch(
            headless=True,
            args=[
                "--use-fake-device-for-media-stream",
                "--use-fake-ui-for-media-stream",
            ],
        )

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        self.state = {
            "attendance_submitted": False,
            "students": [
                {
                    "id": 21,
                    "nim": "2211522001",
                    "nama": "Muhammad Afiq",
                    "nama_panggilan": "Afiq",
                    "email": "afiq@student.unand.ac.id",
                    "asal": "Bukittinggi",
                    "jekel": "L",
                    "kamar_id": 204,
                    "nomor_kamar": "204",
                    "lantai": 2,
                    "nama_gedung": "Gedung Asrama Putra A",
                    "created_at": NOW.isoformat(),
                }
            ],
            "izin_status": "pending",
            "areas": [
                {
                    "id": 7,
                    "nama": "Area Presensi Utama",
                    "deskripsi": "Area uji",
                    "coordinates": [[[100.46, -0.91], [100.47, -0.91], [100.47, -0.92], [100.46, -0.91]]],
                    "is_active": True,
                    "created_at": NOW.isoformat(),
                }
            ],
            "schedules": [],
            "review_actions": [],
            "requests": [],
        }
        self.context = self.browser.new_context(
            viewport={"width": 1440, "height": 1000},
            permissions=["camera", "geolocation"],
            geolocation={"latitude": -0.9145, "longitude": 100.4607, "accuracy": 5},
        )
        self.page: Page = self.context.new_page()
        self.page.set_default_timeout(10000)
        self.page.set_default_navigation_timeout(20000)
        self.page.route("**/api/**", self._mock_api)
        self.page.route(
            "**/tile.openstreetmap.org/**",
            lambda route: route.fulfill(status=200, content_type="image/png", body=b""),
        )

    def tearDown(self):
        self.context.close()

    def login_as(self, role="mahasiswa"):
        user = {
            "id": 1,
            "nim": "2211522001" if role == "mahasiswa" else "fasil01",
            "nama": "Muhammad Afiq" if role == "mahasiswa" else "Ust. Hendra",
            "role": role,
        }
        self.page.add_init_script(
            "localStorage.setItem('access_token', 'e2e-token');"
            f"localStorage.setItem('user', {json.dumps(json.dumps(user))});"
        )

    def open_as(self, path, role="mahasiswa"):
        self.login_as(role)
        self.page.goto(f"{BASE_URL}{path}", wait_until="networkidle")

    def _mock_api(self, route):
        request = route.request
        path = urlparse(request.url).path
        method = request.method
        self.state["requests"].append((method, path, request.url))
        today = TODAY.isoformat()
        now = NOW.isoformat()
        tomorrow = (TODAY + timedelta(days=1)).isoformat()
        sesi_hari_ini = {
            "tanggal": today,
            "server_time": now,
            "sesi_list": [
                {
                    "tipe_sesi": "subuh",
                    "nama_sesi": "Subuh",
                    "tanggal": today,
                    "jam_mulai": "04:30",
                    "jam_selesai": "06:00",
                    "waktu_mulai": (NOW - timedelta(minutes=10)).isoformat(),
                    "waktu_selesai": (NOW + timedelta(hours=1)).isoformat(),
                    "is_aktif": True,
                    "status_sesi": "aktif",
                    "pesan_status": "Sesi sedang berlangsung.",
                    "gedung_nama": "Gedung Asrama Putra A",
                    "sudah_absen": self.state["attendance_submitted"],
                    "presensi_info": None,
                }
            ],
        }
        izin_item = {
            "id": 31,
            "user_id": 21,
            "mahasiswa_id": 21,
            "nama_pemohon": "Muhammad Afiq",
            "nim_pemohon": "2211522001",
            "gedung_id": 1,
            "nama_gedung": "Gedung Asrama Putra A",
            "nomor_kamar": "204",
            "jenis": "full",
            "tanggal_mulai": today,
            "tanggal_selesai": today,
            "sesi": {"id": 1, "kode": "subuh", "nama": "Subuh", "jam_mulai": "04:30", "jam_selesai": "06:00", "is_active": True},
            "alasan": "Perlu beristirahat karena demam.",
            "keterangan": "Perlu beristirahat karena demam.",
            "status": self.state["izin_status"],
            "dokumen": [{"id": 1, "original_name": "surat.png", "mime_type": "image/png", "size_bytes": 1000, "created_at": now}],
            "has_dokumen": True,
            "disetujui_oleh": None,
            "nama_fasil": None,
            "catatan_fasil": None,
            "catatan_reviewer": None,
            "reviewed_at": None,
            "cancelled_at": None,
            "created_at": now,
            "updated_at": now,
        }

        if path == "/api/auth/login" and method == "POST":
            payload = request.post_data_json or {}
            role = "fasil" if payload.get("nim") == "fasil01" else "mahasiswa"
            user = {
                "id": 1,
                "nim": payload.get("nim", ""),
                "nama": "Muhammad Afiq" if role == "mahasiswa" else "Ust. Hendra",
                "role": role,
            }
            return self._json(route, api_response(True, {"access_token": "e2e-token", "user": user}))

        if path == "/api/mahasiswa/presensi/sesi":
            return self._json(route, api_response(True, sesi_hari_ini))
        if path == "/api/sesi":
            return self._json(route, api_response(True, [
                {"id": 1, "kode": "subuh", "nama": "Subuh", "jam_mulai": "04:30", "jam_selesai": "06:00", "is_active": True},
                {"id": 2, "kode": "malam", "nama": "Malam", "jam_mulai": "19:00", "jam_selesai": "21:00", "is_active": True},
            ]))
        if path in ("/api/mahasiswa/presensi/hari-ini",):
            return self._json(route, api_response(True, []))
        if path.endswith("/presensi/riwayat"):
            return self._json(route, api_response(True, {"items": [], "total": 0, "page": 1, "pages": 1}))
        if path.endswith("/presensi/kegiatan"):
            return self._json(route, api_response(True, {"gedung_nama": "Gedung Asrama Putra A", "total": 0, "items": []}))
        if path.endswith("/presensi/validasi-lokasi"):
            return self._json(route, api_response(True, {
                "allowed": True,
                "inside_polygon": True,
                "area_id": 7,
                "area_nama": "Area Presensi Utama",
                "gedung_id": 1,
                "gedung_nama": "Gedung Asrama Putra A",
                "accuracy": 5,
                "max_allowed_accuracy": 50,
                "accuracy_sufficient": True,
            }))
        if path.endswith("/presensi/absen") and method == "POST":
            self.state["attendance_submitted"] = True
            return self._json(route, api_response(True, {
                "location_valid": True,
                "sesi": "subuh",
                "area_nama": "Area Presensi Utama",
                "waktu": now,
                "keterangan": "Presensi berhasil.",
            }))

        if path == "/api/izin/saya" or path == "/api/izin/saya/":
            return self._json(route, api_response(True, {
                "items": [izin_item] if self.state["izin_status"] == "pending" else [],
                "total": 1,
                "page": 1,
                "pages": 1,
                "per_page": 50,
                "has_next": False,
                "has_prev": False,
            }))
        if path == "/api/izin/review":
            status_filter = dict(
                part.split("=", 1) for part in urlparse(request.url).query.split("&") if "=" in part
            ).get("status")
            show_item = self.state["izin_status"] == "pending" and status_filter in (None, "pending", "all")
            return self._json(route, api_response(True, {
                "items": [izin_item] if show_item else [],
                "total": 1 if show_item else 0,
                "page": 1,
                "pages": 1,
                "per_page": 50,
                "has_next": False,
                "has_prev": False,
            }))
        if path == "/api/izin" and method == "POST":
            return self._json(route, api_response(True, izin_item, "Pengajuan izin berhasil dikirim."))
        if path.endswith("/review") and method == "PATCH":
            payload = request.post_data_json or {}
            self.state["review_actions"].append(payload)
            self.state["izin_status"] = "approved" if payload.get("aksi") == "approve" else "rejected"
            return self._json(route, api_response(True, izin_item))
        if path.endswith("/batal") and method == "PATCH":
            self.state["izin_status"] = "cancelled"
            return self._json(route, api_response(True, izin_item))

        if path == "/api/fasil/dashboard/summary":
            return self._json(route, api_response(True, {
                "gedung": {
                    "id": 1, "nama_gedung": "Gedung Asrama Putra A", "total_kamar": 1,
                    "total_mahasiswa": 1, "rata_penghuni_per_kamar": 1,
                    "distribusi_lantai": [{"lantai": 2, "total_kamar": 1, "total_penghuni": 1, "kamar": [{"id": 204, "nomor_kamar": "204", "total_penghuni": 1}]}],
                },
                "kpi": {"total_mahasiswa": 1, "total_kamar": 1, "total_pending_izin": 1, "total_izin_aktif_hari_ini": 0},
                "izin_pending": {"total": 0, "items": []},
                "sesi": {"sesi_aktif": None, "sesi_hari_ini": [], "kegiatan_terbaru": []},
                "tanggal_hari_ini": today,
            }))
        if path == "/api/fasil/gedung-saya":
            return self._json(route, api_response(True, {
                "id": 1, "nama_gedung": "Gedung Asrama Putra A", "jenis_penghuni": "L",
                "total_kamar": 1, "total_penghuni": 1, "sisa_slot_gedung": 3,
                "daftar_kamar": [{"id": 204, "nomor_kamar": "204", "lantai": 2, "total_penghuni": 1, "sisa_slot": 3}],
            }))
        if path == "/api/fasil/mahasiswa" and method == "GET":
            return self._json(route, api_response(True, {
                "gedung_id": 1, "nama_gedung": "Gedung Asrama Putra A",
                "total": len(self.state["students"]), "mahasiswa": self.state["students"],
            }))
        if path == "/api/fasil/mahasiswa" and method == "POST":
            payload = request.post_data_json or {}
            new_student = {
                "id": 22, "nim": payload.get("nim", "2211522002"), "nama": payload.get("nama", "Mahasiswa Baru"),
                "nama_panggilan": "", "email": payload.get("email", "-"), "asal": payload.get("asal", "-"),
                "jekel": "L", "kamar_id": 204, "nomor_kamar": "204", "lantai": 2,
                "nama_gedung": "Gedung Asrama Putra A", "created_at": now,
            }
            self.state["students"].append(new_student)
            return self._json(route, api_response(True, new_student))
        if path.startswith("/api/fasil/mahasiswa/") and method == "PUT":
            payload = request.post_data_json or {}
            for student in self.state["students"]:
                if student["id"] == int(path.rsplit("/", 1)[-1]):
                    student.update(payload)
            return self._json(route, api_response(True, {}))
        if path.startswith("/api/fasil/mahasiswa/") and method == "DELETE":
            self.state["students"] = []
            return self._json(route, api_response(True, None))
        if path == "/api/fasil/users/import":
            return self._json(route, api_response(True, {"created": 1, "rows": 1}, "Impor berhasil diproses."))
        if path == "/api/fasil/mahasiswa/import-csv":
            return self._json(route, api_response(True, {
                "total_baris_diproses": 1, "berhasil_dibuat": 1,
                "berhasil_diperbarui": 0, "gagal_count": 0, "errors": [],
            }, "Import selesai."))
        if path.endswith("/template-csv") or path.endswith("/export"):
            return route.fulfill(status=200, content_type="text/csv", body="nim,nama\n2211522001,Muhammad Afiq\n")
        if path == "/api/fasil/sesi" and method == "GET":
            return self._json(route, api_response(True, {
                "items": self.state["schedules"], "total": len(self.state["schedules"]),
                "page": 1, "pages": 1, "per_page": 50, "server_time": now,
            }))
        if path == "/api/fasil/sesi" and method == "POST":
            self.state["schedules"].append({
                "id": 51, "nama_sesi": "Kegiatan Uji", "tipe_sesi": "kegiatan",
                "tanggal": tomorrow, "waktu_mulai": f"{tomorrow}T10:00:00",
                "waktu_selesai": None, "status": "aktif", "is_aktif": False, "keterangan": None,
            })
            return self._json(route, api_response(True, {}))
        if path.startswith("/api/fasil/sesi/") and method in ("PUT", "DELETE"):
            return self._json(route, api_response(True, {}))
        if path.startswith("/api/fasil/presensi/rekap") and method == "GET":
            return self._json(route, api_response(True, {
                "gedung_id": 1, "nama_gedung": "Gedung Asrama Putra A",
                "summary": [{
                    "nim": "2211522001", "nama": "Muhammad Afiq", "gedung": "Gedung Asrama Putra A",
                    "kamar": "204", "hadir": 20, "terlambat": 1, "alfa": 0,
                    "izin": 1, "sakit": 0, "total": 22, "persentase": 95,
                }],
                "total_mahasiswa": 1,
            }))
        if path.endswith("/presensi/verifikasi"):
            return self._json(route, api_response(True, {
                "gedung_id": 1, "nama_gedung": "Gedung Asrama Putra A", "tanggal": today,
                "server_time": now, "waktu_mulai": now, "waktu_selesai": now,
                "is_active": True, "is_ended": False,
                "counts": {"all": 1, "belum_absen": 1, "hadir": 0, "alfa": 0, "terlambat": 0, "izin": 0, "sakit": 0, "luar_zona": 0, "dalam_zona": 0},
                "items": [{
                    "id": 99, "user_id": 21, "nim": "2211522001", "nama_mahasiswa": "Muhammad Afiq",
                    "gedung": "Gedung Asrama Putra A", "kamar": "204", "sesi": "subuh",
                    "tanggal": today, "waktu": None, "status": "belum_absen",
                    "location_valid": False, "has_record": False,
                }],
                "total": 1, "page": 1, "pages": 1, "per_page": 50,
            }))
        if path == "/api/fasil/polygon" and method == "GET":
            return self._json(route, api_response(True, {
                "gedung_id": 1, "nama_gedung": "Gedung Asrama Putra A", "areas": self.state["areas"],
            }))
        if path.startswith("/api/fasil/polygon/") and method == "PATCH":
            for area in self.state["areas"]:
                area["is_active"] = not area["is_active"]
            return self._json(route, api_response(True, {"is_active": self.state["areas"][0]["is_active"]}))
        if path.startswith("/api/fasil/polygon/") and method == "DELETE":
            self.state["areas"] = []
            return self._json(route, api_response(True, None))
        if path == "/api/fasil/presensi/manual":
            return self._json(route, api_response(True, {}))
        if path.startswith("/api/fasil/presensi/") and path.endswith("/status"):
            return self._json(route, api_response(True, {}))

        return self._json(route, api_response(True, {}))

    @staticmethod
    def _json(route, payload):
        return route.fulfill(
            status=200,
            content_type="application/json",
            body=json.dumps(payload),
        )

    def test_login_validation_password_visibility_help_and_role_redirect(self):
        self.page.goto(f"{BASE_URL}/login", wait_until="networkidle")
        self.page.get_by_role("button", name="Masuk Sekarang").click()
        self.page.get_by_role("alert").filter(has_text="NIM wajib diisi.").wait_for()

        self.page.get_by_label("NIM").fill("2211522001")
        password = self.page.locator("#password-input")
        password.fill("password123")
        self.page.get_by_role("button", name="Tampilkan kata sandi").click()
        self.assertEqual(password.get_attribute("type"), "text")

        self.page.get_by_role("button", name="Lupa Kata Sandi?").click()
        self.page.get_by_role("dialog").get_by_text("pengelola asrama").wait_for()
        self.page.get_by_role("button", name="Mengerti & Tutup").click()

        self.page.get_by_label("Ingat saya di perangkat ini").check()
        self.page.get_by_role("button", name="Masuk Sekarang").click()
        self.page.wait_for_url("**/mahasiswa/dashboard")
        self.assertEqual(self.page.evaluate("localStorage.getItem('remember_nim')"), "2211522001")
        self.assertEqual(self.page.evaluate("localStorage.getItem('access_token')"), "e2e-token")
        self.page.get_by_role("button", name="Buka menu akun").click()
        self.page.get_by_role("menuitem", name="Keluar Sesi").click()
        self.page.get_by_role("dialog").get_by_role("button", name="Logout").click()
        self.page.wait_for_url("**/login")
        self.assertIsNone(self.page.evaluate("localStorage.getItem('access_token')"))

    def test_student_dashboard_history_and_attendance_sessions(self):
        self.open_as("/mahasiswa/dashboard")
        self.page.get_by_role("heading", name="Presensi Hari Ini").wait_for()
        self.page.get_by_role("link", name="Riwayat Presensi").click()
        self.page.get_by_role("heading", name="Riwayat Presensi Pribadi").wait_for()
        self.page.get_by_role("button", name="Bulan sebelumnya").click()
        self.page.get_by_role("button", name="Bulan Selanjutnya").click()
        self.page.locator("select").nth(2).select_option("hadir")
        self.page.get_by_role("button", name="Terbaru").click()
        self.page.get_by_role("link", name="Ambil Presensi Baru").click()
        self.page.get_by_role("heading", name="Ambil Presensi Mahasiswa").wait_for()
        self.page.get_by_role("tab", name="Malam").click()
        self.assertTrue(self.page.get_by_role("tab", name="Malam").get_attribute("aria-selected") == "true")
        self.page.get_by_role("tab", name="Kegiatan").click()
        self.assertTrue(self.page.get_by_role("tab", name="Kegiatan").get_attribute("aria-selected") == "true")

    def test_student_camera_geofence_and_attendance_submission(self):
        self.open_as("/mahasiswa/presensi")
        capture = self.page.get_by_role("button", name="Ambil Foto Selfie")
        capture.wait_for()
        capture.wait_for(state="visible")
        self.page.wait_for_function(
            "() => { const button = document.querySelector('button[aria-label=\"Ambil Foto Selfie\"]'); return button && !button.disabled; }",
            timeout=20000,
        )
        capture.click()
        self.page.get_by_text("Area Presensi Utama").first.wait_for(timeout=15000)
        self.page.get_by_role("button", name="Kirim Bukti Presensi").click()
        self.page.get_by_role("heading", name="Presensi Langsung Hadir!").wait_for()
        self.assertTrue(any(path.endswith("/presensi/absen") for _, path, _ in self.state["requests"]))

    def test_student_leave_submission_validation_and_history_filter(self):
        self.open_as("/mahasiswa/izin")
        self.page.get_by_role("heading", name="Perizinan Mahasiswa").wait_for()
        self.page.get_by_role("button", name="Kirim Pengajuan Izin").click()
        self.page.get_by_text("Dokumen bukti pendukung wajib diunggah untuk izin penuh").wait_for()

        self.page.locator('input[type="file"]').set_input_files({
            "name": "bukti-sakit.png",
            "mimeType": "image/png",
            "buffer": b"fake image data",
        })
        self.page.get_by_placeholder("Tuliskan keterangan detail alasan pengajuan perizinan...").fill("Sakit dan perlu beristirahat.")
        self.page.get_by_role("button", name="Kirim Pengajuan Izin").click()
        self.page.get_by_text("Pengajuan izin penuh").wait_for()

        self.page.get_by_role("button", name="Setengah Hari (Half Day)").click()
        self.page.get_by_placeholder("Tuliskan keterangan detail alasan pengajuan perizinan...").fill("Sakit dan perlu istirahat.")
        self.page.get_by_role("button", name="Kirim Pengajuan Izin").click()
        self.page.get_by_text("berhasil dikirim dan menunggu verifikasi").wait_for()
        self.assertTrue(any(method == "POST" and path == "/api/izin" for method, path, _ in self.state["requests"]))

    def test_facilitator_dashboard_and_attendance_verification(self):
        self.open_as("/fasilitator/dashboard", role="fasil")
        self.page.get_by_text("Gedung Asrama Putra A").wait_for()
        self.page.goto(f"{BASE_URL}/fasilitator/verifikasi", wait_until="networkidle")
        self.page.get_by_role("heading", name="Verifikasi Presensi").wait_for()
        self.page.get_by_placeholder("Cari NIM atau nama...").fill("Afiq")
        self.page.wait_for_timeout(500)
        self.assertTrue(any("search=Afiq" in url for _, _, url in self.state["requests"]))
        self.page.get_by_role("button", name="Malam").click()
        self.assertTrue(any("sesi=malam" in url for _, _, url in self.state["requests"]))

    def test_facilitator_leave_review_requires_rejection_reason(self):
        self.open_as("/fasilitator/izin", role="fasil")
        self.page.get_by_role("heading", name="Peninjauan Perizinan Asrama").wait_for()
        self.page.get_by_role("button", name="Tolak", exact=True).click()
        self.page.get_by_role("heading", name="Tolak Pengajuan Izin").wait_for()
        self.page.get_by_role("button", name="Konfirmasi Tolak").click()
        self.page.get_by_text("Alasan penolakan wajib diisi.").wait_for()
        self.page.get_by_placeholder("Contoh: Bukti surat dokter tidak jelas atau tanggal izin tidak sesuai...").fill("Bukti kurang jelas")
        self.page.get_by_role("button", name="Konfirmasi Tolak").click()
        self.page.wait_for_function("() => !document.body.innerText.includes('Tolak Pengajuan Izin')")
        self.assertTrue(any(method == "PATCH" and path.endswith("/review") for method, path, _ in self.state["requests"]))

    def test_facilitator_approval_and_admin_read_only_review(self):
        self.open_as("/fasilitator/izin", role="fasil")
        self.page.once("dialog", lambda dialog: dialog.accept())
        self.page.get_by_role("button", name="Setujui", exact=True).click()
        self.page.wait_for_function("() => !document.body.innerText.includes('Muhammad Afiq')")
        self.assertEqual(self.state["review_actions"][-1]["aksi"], "approve")

        self.state["izin_status"] = "pending"
        self.open_as("/fasilitator/izin", role="admin")
        self.page.get_by_text("Mode Read-Only (Admin)").wait_for()
        self.assertEqual(self.page.get_by_role("button", name="Setujui", exact=True).count(), 0)
        self.assertEqual(self.page.get_by_role("button", name="Tolak", exact=True).count(), 0)

    def test_facilitator_schedule_validation_and_creation(self):
        self.open_as("/fasilitator/jadwal", role="fasil")
        self.page.get_by_role("heading", name="Jadwal Kegiatan Asrama").wait_for()
        self.page.get_by_role("button", name="Akan Datang").click()
        self.page.get_by_role("button", name="Tambah Jadwal").click()
        self.page.get_by_role("heading", name="Tambah Jadwal Kegiatan").wait_for()
        self.page.get_by_placeholder("Ketik nama kegiatan asrama (misal: Apel Malam, Senam Pagi, dll.)...").fill("Kegiatan Uji")
        self.page.get_by_role("button", name="Simpan Jadwal").click()
        self.page.get_by_text("Silakan pilih tanggal kegiatan.").wait_for()
        self.page.get_by_role("button", name="Pilih Tanggal Kegiatan").click()
        next_day = TODAY + timedelta(days=1)
        self.page.get_by_role("button", name=str(next_day.day), exact=True).click()
        self.page.get_by_role("button", name="Pilih Jam Mulai").click()
        self.page.get_by_role("button", name="10:00", exact=True).click()
        self.page.get_by_role("button", name="Simpan Jadwal").click()
        self.page.get_by_text("Jadwal kegiatan berhasil dibuat.").wait_for()
        self.assertTrue(any(method == "POST" and path == "/api/fasil/sesi" for method, path, _ in self.state["requests"]))

    def test_facilitator_attendance_report_filter_and_csv_export(self):
        self.open_as("/fasilitator/rekap", role="fasil")
        self.page.get_by_role("heading", name="Rekap & Laporan Kehadiran").wait_for()
        self.page.get_by_text("Muhammad Afiq").wait_for()
        self.page.get_by_label("Status Disiplin:").select_option("baik")
        self.page.get_by_placeholder("Cari nama, NIM, atau kamar...").fill("2211522001")
        with self.page.expect_download() as download:
            self.page.get_by_role("button", name="Unduh Rekap CSV").click()
        self.assertTrue(download.value.suggested_filename.endswith(".csv"))

    def test_facilitator_student_management_and_bulk_user_import(self):
        self.open_as("/fasilitator/mahasiswa", role="admin")
        self.page.get_by_role("heading", name="Data Master Mahasiswa").wait_for()
        self.page.get_by_text("Muhammad Afiq").wait_for()
        self.page.get_by_role("button", name="Tambah Mahasiswa").click()
        self.page.get_by_role("heading", name="Tambah Mahasiswa Penghuni").wait_for()
        self.page.get_by_placeholder("221152xxxx", exact=True).fill("2211522002")
        self.page.get_by_placeholder("Nama Lengkap").fill("Mahasiswa Baru")
        self.page.get_by_role("button", name="Simpan Mahasiswa").click()
        self.page.get_by_role("status").get_by_text("berhasil ditambahkan").wait_for()
        self.assertTrue(any(method == "POST" and path == "/api/fasil/mahasiswa" for method, path, _ in self.state["requests"]))

        student_row = self.page.get_by_role("row").filter(has_text="Muhammad Afiq")
        student_row.get_by_role("button", name="Edit").click()
        self.page.get_by_role("heading", name="Edit Data Mahasiswa").wait_for()
        self.page.locator("form input").first.fill("Muhammad Afiq Updated")
        self.page.get_by_role("button", name="Simpan Perubahan").click()
        self.page.get_by_role("status").get_by_text("berhasil diperbarui").wait_for()
        updated_row = self.page.get_by_role("row").filter(has_text="Muhammad Afiq Updated")
        updated_row.get_by_role("button", name="Hapus").click()
        self.page.get_by_role("heading", name="Konfirmasi Hapus Mahasiswa").wait_for()
        self.page.get_by_role("button", name="Ya, Hapus").click()
        self.page.get_by_text("Belum ada mahasiswa yang terdaftar").wait_for()
        self.assertTrue(any(method == "PUT" and path.startswith("/api/fasil/mahasiswa/") for method, path, _ in self.state["requests"]))
        self.assertTrue(any(method == "DELETE" and path.startswith("/api/fasil/mahasiswa/") for method, path, _ in self.state["requests"]))

        self.page.goto(f"{BASE_URL}/fasilitator/pengguna", wait_until="networkidle")
        self.page.get_by_role("heading", name="Impor Pengguna Massal").wait_for()
        self.page.get_by_label("File Data Pengguna (.csv, .xlsx)").set_input_files({
            "name": "users.csv",
            "mimeType": "text/csv",
            "buffer": b"nim,nama,password\n2211522003,Test User,password123\n",
        })
        self.page.get_by_role("button", name="Mulai Impor Pengguna").click()
        self.page.get_by_role("status").get_by_text("Impor berhasil diproses.").wait_for()
        self.assertTrue(any(method == "POST" and path == "/api/fasil/users/import" for method, path, _ in self.state["requests"]))

    def test_facilitator_geofence_area_toggle_and_delete(self):
        self.open_as("/fasilitator/area-absensi", role="fasil")
        self.page.get_by_role("heading", name="Daftar Area Polygon Terdaftar").wait_for()
        self.page.get_by_text("Area Presensi Utama").wait_for()
        self.page.get_by_role("button", name="Nonaktifkan").click()
        self.page.get_by_text("Nonaktif").wait_for()
        row = self.page.get_by_role("row").filter(has_text="Area Presensi Utama")
        row.get_by_role("button", name="Hapus").click()
        row.get_by_role("button", name="Ya").click()
        self.page.get_by_text("Belum ada area polygon yang terdaftar").wait_for()
        self.assertTrue(any(method == "PATCH" and "/api/fasil/polygon/" in path for method, path, _ in self.state["requests"]))
        self.assertTrue(any(method == "DELETE" and "/api/fasil/polygon/" in path for method, path, _ in self.state["requests"]))


if __name__ == "__main__":
    unittest.main(verbosity=2)
