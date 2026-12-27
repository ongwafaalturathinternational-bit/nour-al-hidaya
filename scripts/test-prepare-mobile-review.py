import importlib.util
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile


spec = importlib.util.spec_from_file_location("mobile_review", Path(__file__).with_name("prepare-mobile-review.py"))
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)
REVISION = "a" * 40


class MobileReviewTest(unittest.TestCase):
    def fixture(self, target, revision=REVISION, environ="staging", demo=review.NOUR_DEMO):
        with ZipFile(target, "w") as archive:
            for name in review.STATIC_FILES:
                archive.writestr(name, b"asset")
            for name in review.PUBLIC_PAGES:
                script = demo if name == "nour-al-hidaya.html" else ""
                archive.writestr(name, f'<html><head></head><body data-wat-staging-revision="{revision}">'
                                 f"<script>{script}</script></body></html>")
            archive.writestr("firebase-init.js", f'window.WAT_FIREBASE_ENV = "{environ}";\nconst key = "fixture";')
            for path in ["api/operation", "sw.js", "finance.html", "private.txt"]:
                archive.writestr(path, b"fixture ignored by the allowlist")
        return sha256(target.read_bytes()).hexdigest()

    def test_scope_and_headers(self):
        with TemporaryDirectory() as temp:
            path = Path(temp) / "fixture.zip"
            files = review.mobile_review(path, REVISION, self.fixture(path))
            self.assertEqual(files["firebase-init.js"], review.NO_FIREBASE)
            self.assertIn(b"const DEMO_MODE = false;", files["nour-al-hidaya.html"])
            for name in review.PUBLIC_PAGES:
                self.assertIn(b"data-wat-mobile-review", files[name])
                self.assertIn(b"connect-src 'none'", files[name])
            self.assertNotIn("api/operation", files)
            self.assertNotIn("finance.html", files)
            self.assertNotIn("sw.js", files)
            self.assertNotIn("private.txt", files)
            self.assertIn(b"frame-ancestors 'none'", files["_headers"])

    def test_rejects_wrong_archive(self):
        with TemporaryDirectory() as temp:
            path = Path(temp) / "fixture.zip"
            self.fixture(path)
            with self.assertRaisesRegex(ValueError, "empreinte"):
                review.mobile_review(path, REVISION, "0" * 64)

    def test_rejects_wrong_target(self):
        with TemporaryDirectory() as temp:
            path = Path(temp) / "fixture.zip"
            for values in ({"environ": "production"}, {"revision": "b" * 40}):
                digest = self.fixture(path, **values)
                with self.assertRaisesRegex(ValueError, "révision staging"):
                    review.mobile_review(path, REVISION, digest)

    def test_rejects_unknown_demo_switch(self):
        with TemporaryDirectory() as temp:
            path = Path(temp) / "fixture.zip"
            with self.assertRaisesRegex(ValueError, "démonstration Nour"):
                review.mobile_review(path, REVISION, self.fixture(path, demo="const DEMO_MODE = true;"))


if __name__ == "__main__":
    unittest.main()
