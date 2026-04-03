# -*- coding: utf-8 -*-
"""
Seed script — Cold Hard Scoop
Inserts 10 real Meijer ice cream products with nutrition facts, retailer links, and tags.
Run once: python scripts/seed_products.py
"""

import json
import urllib.request
import urllib.error

import os

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SERVICE_KEY  = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

if not SUPABASE_URL or not SERVICE_KEY:
    raise SystemExit("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars before running.")

HEADERS = {
    "apikey": SERVICE_KEY,
    "Authorization": f"Bearer {SERVICE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation",
}

# ── Helpers ───────────────────────────────────────────────────────────────────

def post(path, body):
    url = SUPABASE_URL + path
    data = json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, headers=HEADERS, method="POST")
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        msg = e.read().decode()
        raise RuntimeError(f"POST {path} → {e.code}: {msg}")

def upsert(path, body, on_conflict):
    url = SUPABASE_URL + path + f"?on_conflict={on_conflict}"
    data = json.dumps(body).encode()
    headers = dict(HEADERS)
    headers["Prefer"] = "return=representation,resolution=merge-duplicates"
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        msg = e.read().decode()
        raise RuntimeError(f"UPSERT {path} → {e.code}: {msg}")

# ── Tag taxonomy ──────────────────────────────────────────────────────────────

TAGS = [
    "vanilla",
    "chocolate",
    "mint",
    "cherry",
    "cookies-and-cream",
    "gluten-free",
    "organic",
    "vegan",
    "sorbet",
    "low-calorie",
    "michigan-made",
]

# ── Product data ──────────────────────────────────────────────────────────────
# Each entry: product fields, nutrition fields, meijer_product_id, tags list

PRODUCTS = [
    {
        "product": {
            "name": "Blue Moon",
            "brand": "Hudsonville Ice Cream",
            "manufacturer_desc": (
                "A creamy and smooth, mysterious flavor born right here in the state of Michigan. "
                "Sweet and fruity with a flavor that no one can quite put their finger on — it's Blue Moon."
            ),
            "image_url": "https://www.hudsonvilleicecream.com/wp-content/uploads/2023/03/HUD23_ProductDetail_Hero_Blue-Moon.png",
        },
        "nutrition": {
            "calories": 180,
            "total_fat": 9,
            "trans_fat": 0,
            "added_sugars": None,
            "ingredients": (
                "Milk, cream, sugar, corn syrup, skim milk, whey, natural and artificial flavor, "
                "mono and diglycerides, blue 1, cellulose gum, guar gum, annatto (color)."
            ),
        },
        "meijer_id": "85843600559",
        "tags": ["michigan-made"],
    },
    {
        "product": {
            "name": "Traverse City Cherry Fudge",
            "brand": "Hudsonville Ice Cream",
            "manufacturer_desc": (
                "Named after the cherry capital of the world — creamy amaretto ice cream loaded with "
                "chunks of cherries and finished with a thick fudge swirl."
            ),
            "image_url": "https://www.hudsonvilleicecream.com/wp-content/uploads/2023/03/HUD23_ProductDetail_Hero_Traverse-City-Cherry-Fudge.png",
        },
        "nutrition": {
            "calories": 210,
            "total_fat": 9,
            "trans_fat": 0,
            "added_sugars": None,
            "ingredients": (
                "Milk, cream, sugar, corn syrup, cherries, skim milk, peanut oil, whey, alkalized cocoa, "
                "high fructose corn syrup, salt, mono and diglycerides, soy lecithin, cellulose gum, "
                "modified corn starch, natural flavors, citric acid, red 40, carrageenan, guar gum, annatto (color)."
            ),
        },
        "meijer_id": "85843600579",
        "tags": ["michigan-made", "cherry", "chocolate"],
    },
    {
        "product": {
            "name": "Mint Deer Traxx",
            "brand": "Hudsonville Ice Cream",
            "manufacturer_desc": (
                "Sweet mint ice cream with a thick fudge swirl and mint-filled chocolate cups "
                "throughout. A Michigan twist on classic mint chip."
            ),
            "image_url": "https://www.hudsonvilleicecream.com/wp-content/uploads/2025/04/Mint-Deer-Traxx-Flavor-Product-Shot.png",
        },
        "nutrition": {
            "calories": 230,
            "total_fat": 11,
            "trans_fat": 0,
            "added_sugars": None,
            "ingredients": (
                "Milk, cream, sugar, mint cups (sugar, coconut oil, cocoa, palm oil, skim milk, milk, "
                "cocoa powder, soy lecithin, peppermint oil, natural vanilla extract, salt, vanillin, "
                "FD&C Yellow #5 Lake, FD&C Blue #1 Lake), corn syrup, water, skim milk, peanut oil "
                "(refined), whey, cocoa, cocoa powder, mono & diglycerides, corn starch, salt, soy "
                "lecithin, cellulose gum, FD&C Yellow 45, FD&C Blue E1, guar gum, natural flavor, "
                "annatto, xanthan gum."
            ),
        },
        "meijer_id": "85843600565",
        "tags": ["michigan-made", "mint", "chocolate"],
    },
    {
        "product": {
            "name": "Vanilla Bean",
            "brand": "Hudsonville Ice Cream",
            "manufacturer_desc": (
                "Creamy vanilla ice cream with traces of real vanilla bean flecks for a fresh, "
                "natural finish. Made with simple, quality ingredients."
            ),
            "image_url": "https://www.hudsonvilleicecream.com/wp-content/uploads/2023/03/HUD23_ProductDetail_Hero_Vanilla-Bean.png",
        },
        "nutrition": {
            "calories": 170,
            "total_fat": 8,
            "trans_fat": 0,
            "added_sugars": None,
            "ingredients": (
                "Milk, cream, cane sugar, skim milk, vanilla, locust bean gum, guar gum."
            ),
        },
        "meijer_id": "85843600556",
        "tags": ["michigan-made", "vanilla", "gluten-free"],
    },
    {
        "product": {
            "name": "Cookies 'N Cream",
            "brand": "Hudsonville Ice Cream",
            "manufacturer_desc": (
                "Creamy vanilla ice cream mixed generously with cream-filled chocolate cookie pieces. "
                "A classic combination done the Michigan way."
            ),
            "image_url": "https://www.hudsonvilleicecream.com/wp-content/uploads/2023/03/HUD23_ProductDetail_Hero_Cookies-n-Cream.png",
        },
        "nutrition": {
            "calories": 200,
            "total_fat": 9,
            "trans_fat": 0,
            "added_sugars": None,
            "ingredients": (
                "Milk, cream, sugar, corn syrup, skim milk, whey, enriched flour (wheat flour, niacin, "
                "reduced iron, thiamin mononitrate, riboflavin, folic acid), soybean and palm oil, "
                "alkalized cocoa, invert sugar, mono and diglycerides, corn flour, corn starch, chocolate, "
                "cellulose gum, salt, leavening (baking soda, monocalcium phosphate), natural and "
                "artificial flavors, guar gum, soy lecithin, annatto (color), vanilla."
            ),
        },
        "meijer_id": "85843600564",
        "tags": ["michigan-made", "chocolate", "cookies-and-cream"],
    },
    {
        "product": {
            "name": "Cherry Garcia",
            "brand": "Ben & Jerry's",
            "manufacturer_desc": (
                "Cherry ice cream with cherries and fudge flakes. Named in 1987 for Grateful Dead "
                "guitarist Jerry Garcia — the first ice cream ever named for a real person."
            ),
            "image_url": None,
        },
        "nutrition": {
            "calories": 240,
            "total_fat": 13,
            "trans_fat": 0,
            "added_sugars": 20,
            "ingredients": (
                "Cream, skim milk, liquid sugar (sugar, water), water, cherries, sugar, egg yolks, "
                "coconut oil, cocoa (processed with alkali), cocoa powder, fruit and vegetable juice "
                "(for color), guar gum, natural flavor, lemon juice concentrate, carrageenan, soy "
                "lecithin, vanilla extract."
            ),
        },
        "meijer_id": "7684010015",
        "tags": ["cherry", "chocolate", "gluten-free"],
    },
    {
        "product": {
            "name": "Everything But The...",
            "brand": "Ben & Jerry's",
            "manufacturer_desc": (
                "Chocolate and vanilla ice creams with peanut butter cups, fudge-covered almonds, "
                "heath bar pieces, and white chocolatey chunks. Everything but the kitchen sink."
            ),
            "image_url": None,
        },
        "nutrition": {
            "calories": 310,
            "total_fat": 17,
            "trans_fat": 0,
            "added_sugars": 28,
            "ingredients": (
                "Cream, liquid sugar (sugar, water), skim milk, water, sugar, coconut oil, cocoa "
                "(processed with alkali), egg yolks, almonds, peanuts, partially defatted peanut flour, "
                "milk, cocoa, soy lecithin, salt, vanilla extract, guar gum, milk fat, butterfat, "
                "natural flavor, peanut oil, invert sugar, carrageenan, canola oil, safflower seed oil, sea salt."
            ),
        },
        "meijer_id": "7684010134",
        "tags": ["chocolate"],
    },
    {
        "product": {
            "name": "Natural Vanilla",
            "brand": "Breyers",
            "manufacturer_desc": (
                "Made with just five simple ingredients including sustainably-farmed real vanilla. "
                "Breyers has been keeping it simple since 1866."
            ),
            "image_url": None,
        },
        "nutrition": {
            "calories": 130,
            "total_fat": 4.5,
            "trans_fat": 0,
            "added_sugars": 14,
            "ingredients": (
                "Milk, cream, sugar, vegetable gum (tara), natural flavor."
            ),
        },
        "meijer_id": "7756725423",
        "tags": ["vanilla", "gluten-free"],
    },
    {
        "product": {
            "name": "Brown Butter Almond Brittle",
            "brand": "Jeni's Splendid Ice Creams",
            "manufacturer_desc": (
                "Rich buttercream ice cream with golden pockets of handmade almond brittle — sweet, "
                "salty, and crunchy. Inspired by krokan, a Scandinavian toffee candy."
            ),
            "image_url": "https://jenis.com/cdn/shop/products/PDP-BrownButterAlmondBrittle-VolcanoPint.jpg?v=1646238250",
        },
        "nutrition": {
            "calories": 340,
            "total_fat": 21,
            "trans_fat": 0.5,
            "added_sugars": 19,
            "ingredients": (
                "Nonfat Milk, Cream, Cane Sugar, Almond Brittle (Sugar, Tapioca Syrup, Butter "
                "(Cream, Salt), Almonds, Baking Soda), Tapioca Syrup, Sea Salt, Natural Flavors. "
                "Contains: Milk, Almonds."
            ),
        },
        "meijer_id": "85316900253",
        "tags": ["gluten-free"],
    },
    {
        "product": {
            "name": "Organic Vanilla Bean",
            "brand": "Alden's Organic",
            "manufacturer_desc": (
                "USDA certified organic vanilla bean ice cream made with real organic ingredients. "
                "Creamy, clean, and free of synthetic additives."
            ),
            "image_url": None,
        },
        "nutrition": {
            "calories": 200,
            "total_fat": 12,
            "trans_fat": 0,
            "added_sugars": 16,
            "ingredients": (
                "Milk (Organic), Cream (Organic), Cane Sugar (Organic), Tapioca Syrup (Organic), "
                "Tapioca Starch (Organic), Vanilla Extract (Organic), Guar Gum (Organic), Soy "
                "Lecithin (Organic), Ground Vanilla Beans (Organic), Locust Bean Gum (Organic), "
                "Xanthan Gum."
            ),
        },
        "meijer_id": "7260974185",
        "tags": ["vanilla", "organic", "gluten-free"],
    },
]

# Tags to add to the existing Chubby Hubby test product
CHUBBY_HUBBY_ID = "dae812f6-a9dc-425e-89a2-5ca5f8bb4ac5"
CHUBBY_HUBBY_TAGS = ["chocolate"]
CHUBBY_HUBBY_NUTRITION = {
    "calories": 340,
    "total_fat": 20,
    "trans_fat": 0,
    "added_sugars": 26,
    "ingredients": (
        "Cream, liquid sugar (sugar, water), skim milk, peanut butter (peanuts, salt), "
        "water, sugar, soy lecithin, coconut oil, egg yolks, natural flavor, guar gum, "
        "carrageenan, vanilla extract. Waffle cone pieces: enriched wheat flour, sugar, "
        "vegetable oil, cocoa, salt. Fudge: sugar, coconut oil, cocoa, soy lecithin, salt."
    ),
}

# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    print("=== Cold Hard Scoop Seed Script ===\n")

    # 1. Upsert tags
    print("1. Creating tag taxonomy...")
    tag_id_map = {}
    for tag_name in TAGS:
        result = upsert("/rest/v1/tags", {"name": tag_name}, "name")
        tag_id = result[0]["id"]
        tag_id_map[tag_name] = tag_id
        print(f"   ✓ {tag_name} ({tag_id[:8]}...)")

    print()

    # 2. Insert products
    print("2. Inserting products...")
    inserted_product_ids = []

    for entry in PRODUCTS:
        p = entry["product"]
        result = post("/rest/v1/products", p)
        pid = result[0]["id"]
        inserted_product_ids.append(pid)
        print(f"   ✓ {p['brand']} — {p['name']} ({pid[:8]}...)")

        # Nutrition facts
        nf = dict(entry["nutrition"])
        nf["product_id"] = pid
        post("/rest/v1/nutrition_facts", nf)

        # Meijer retailer link
        meijer_url = f"https://www.meijer.com/p/{entry['meijer_id']}"
        post("/rest/v1/retailer_links", {
            "product_id": pid,
            "retailer_name": "meijer",
            "canonical_url": meijer_url,
        })

        # Tags
        for tag_name in entry["tags"]:
            tag_id = tag_id_map.get(tag_name)
            if tag_id:
                upsert("/rest/v1/product_tags", {
                    "product_id": pid,
                    "tag_id": tag_id,
                }, "product_id,tag_id")

    print()

    # 3. Update existing Chubby Hubby test product
    print("3. Updating existing Chubby Hubby test product...")

    # Upsert nutrition facts
    try:
        nf = dict(CHUBBY_HUBBY_NUTRITION)
        nf["product_id"] = CHUBBY_HUBBY_ID
        upsert("/rest/v1/nutrition_facts", nf, "product_id")
        print("   ✓ Nutrition facts added")
    except Exception as e:
        print(f"   ⚠ Nutrition: {e}")

    # Tags
    for tag_name in CHUBBY_HUBBY_TAGS:
        tag_id = tag_id_map.get(tag_name)
        if tag_id:
            try:
                upsert("/rest/v1/product_tags", {
                    "product_id": CHUBBY_HUBBY_ID,
                    "tag_id": tag_id,
                }, "product_id,tag_id")
                print(f"   ✓ Tag: {tag_name}")
            except Exception as e:
                print(f"   ⚠ Tag {tag_name}: {e}")

    print()
    print(f"=== Done! Inserted {len(PRODUCTS)} products + updated Chubby Hubby ===")
    print(f"    Tags created: {len(TAGS)}")
    print("    Visit http://localhost:3000 to see the results.")


if __name__ == "__main__":
    import sys, io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    main()
