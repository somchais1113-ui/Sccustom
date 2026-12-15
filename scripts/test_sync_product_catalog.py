import tempfile
import unittest
from pathlib import Path
from PIL import Image
from sync_product_catalog import build, parse_variant, photo_frame


class CatalogTest(unittest.TestCase):
    def test_new_push_and_brand_discovery(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            folder = root / "assets/products/quantum/QTM-000111_TEST 05"
            folder.mkdir(parents=True)
            def pen(path):
                img = Image.new("RGBA", (400, 100))
                img.paste((40, 90, 170, 255), (20, 35, 380, 65))
                img.save(path)
            pen(folder/"000111_ชื่อสินค้า_ฟ้า.png")
            pen(folder/"000111_ชื่อสินค้า_ชมพู.png")
            pen(folder/"00011X_ชื่อสินค้า_ดำ.png")
            first = build(root)
            self.assertEqual(len(first), 1)
            self.assertEqual(first[0]["id"], "QTM-000111")
            self.assertEqual(len(first[0]["variants"]), 3)
            self.assertEqual(sum(v.get("sku")=="000111" for v in first[0]["variants"]), 2)
            self.assertEqual(sum("sku" not in v for v in first[0]["variants"]), 1)
            self.assertTrue(first[0]["previewOnly"])
            self.assertFalse(first[0]["verified"])
            self.assertEqual(build(root), first)
            next_folder = root/"assets/products/elephant/000222_Elephant_New Model"
            next_folder.mkdir(parents=True)
            pen(next_folder/"000222_Navy Blue.png")
            second = build(root)
            self.assertEqual(len(second), 2)
            self.assertEqual(second[1]["series"], "NEW MODEL")
            self.assertEqual(second[1]["brand"], "Elephant")
            for p in second:
                for v in p["variants"]:
                    with Image.open(root/v["photo"].split("?")[0]) as img:
                        self.assertEqual(img.size, (1300, 202))
                        self.assertEqual(img.mode, "RGBA")
                        frame=v["photoFrame"]
                        self.assertEqual(frame["width"],1300)
                        self.assertEqual(frame["right"]-frame["left"],360)

    def test_photo_bounds_ignore_transparent_and_white_padding(self):
        with tempfile.TemporaryDirectory() as temp:
            for mode, bg in [("RGBA",(0,0,0,0)),("RGB",(255,255,255))]:
                path=Path(temp)/f"{mode}.png"
                image=Image.new(mode,(1300,202),bg)
                image.paste((80,120,180),(95,50,1203,150))
                image.save(path)
                self.assertEqual(photo_frame(path),dict(width=1300,height=202,left=95,right=1203))

    def test_actual_source_patterns(self):
        for file, key, sku in [
            ("QTM_31422x_ชื่อรุ่น เขียว 0.5.psd","green",None),
            ("306045_ชื่อรุ่น 0.5 น้ำตาล.psd","brown","306045"),
            ("295844_ชื่อรุ่น_Blue Sky.psd","sky","295844"),
        ]:
            color, v = parse_variant(Path(file), "QTM")
            self.assertEqual(color, key)
            self.assertEqual(v.get("sku"), sku)


if __name__ == "__main__":
    unittest.main()
