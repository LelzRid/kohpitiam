# Panduan Generate Aset Karakter Full-Body & Sprite Sheet — KOHPITIAM

Karena engine game kita sudah mendukung **pemotongan background otomatis (`tools/process_sprites.py` memakai `rembg isnet-anime`)** dan **auto-loading sprite sheet**, kamu cukup menaruh gambar yang sudah di-generate ke folder:

```text
c:\Users\PF3VT\Games\kohpitiam\assets\sprites\raw\
```

Lalu kabari aku — aku akan langsung jalankan `python tools/process_sprites.py` dan seluruh karakter di gameplay & cutscene otomatis berubah menjadi **karakter anime full-body ilustrasi asli!**

---

## Aturan Penamaan File (Super Simpel!)
- **Full-Body Berdiri / Idle (1 gambar)**: `<id>.png` — contoh: `awen.png`, `kaksiti.png`, `bryan.png`
- **Animasi Jalan / Lari (Strip horizontal 4 frame)**: `<id>_walk.png` atau `<id>_run.png` — contoh: `awen_walk.png`, `jukir_run.png`
- **Tips Background**: Selalu minta **pure solid white background (`#FFFFFF`)** tanpa bayangan lantai, agar `rembg` memotong siluet rambut & baju 100% bersih sempurna!

---

## Daftar Prompt Siap Copy-Paste (Style 32-Bit Anime × *A Space for the Unbound*)

### 1. `awen.png` (atau `awen_walk.png`) — Awen (Protagonis)
> **Prompt Berdiri (`awen.png`)**:
> `Full-body 2D anime game character sprite of a friendly young Indonesian-Chinese male barista in his early 20s, human anime proportions (1:6 head-to-body ratio, NOT chibi), spiky parted black hair, round thin dark glasses, emerald-green collared shirt with rolled sleeves, brown canvas barista apron with brass buttons, dark charcoal trousers, brown sneakers, holding a small ledger notebook, three-quarter front view, warm 32-bit indie pixel-anime art style like A Space for the Unbound and Coffee Talk, crisp dark brown lineart, cel shading, full body head to toe, centered, isolated on pure solid flat white background #FFFFFF, no floor shadow, no text.`

> **Prompt Animasi Jalan 4 Frame (`awen_walk.png`)**:
> `Horizontal 4-frame side-view walking animation sprite sheet of the exact same young Indonesian-Chinese male barista (spiky black hair, round glasses, emerald green shirt, brown apron, dark pants, human anime proportions 1:6 NOT chibi), 4 equally spaced full-body frames in one straight horizontal row facing right, smooth walk cycle, warm 32-bit anime pixel-art style like A Space for the Unbound, crisp dark outline, isolated on pure solid flat white background #FFFFFF, no grid lines, no text.`

### 2. `pakhok.png` — Pak Hok (Ayah)
> `Full-body 2D anime game character sprite of a kind elderly Indonesian-Chinese kopitiam owner in his 60s, human anime proportions (NOT chibi), neatly combed silver-white hair, white mustache, thin round wire glasses, cream collared shirt under a warm chestnut-brown buttoned waistcoat vest, dark brown trousers, leather shoes, warm gentle smile, three-quarter view, warm 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 3. `kaksiti.png` — Kak Siti (Barista Senior)
> `Full-body 2D anime game character sprite of a warm young Indonesian woman barista in her 20s, human anime proportions (NOT chibi), emerald-teal draped hijab with small gold pin, cream long-sleeve blouse, mustard-yellow barista apron with silver pen in chest pocket, dark teal long trousers, brown flats, cheerful confident pose, warm 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 4. `bryan.png` — Bryan (Rival Kafe Modern)
> `Full-body 2D anime game character sprite of a cocky wealthy young Indonesian rival cafe owner, human anime proportions (NOT chibi), styled swept chestnut-brown hair, sleek dark rectangular sunglasses, dark charcoal designer blazer over black shirt with electric neon-magenta inner collar trim, slim black trousers, glossy black loafers, smug hands-in-pocket pose, 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 5. `jukir.png` (atau `jukir_run.png`) — Oknum Jukir Pungli
> `Full-body 2D anime game character sprite of a mischievous Indonesian illegal parking attendant man, human anime proportions (NOT chibi), dark navy baseball cap, olive-grey t-shirt under bright orange safety vest with silver reflective stripes, silver whistle on neck lanyard, dark cargo pants, worn sneakers, 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 6. `ormas.png` — Bos Ormas
> `Full-body 2D anime game character sprite of a muscular intimidating Indonesian street-organization boss man, human anime proportions (NOT chibi), red tilted military beret with brass badge, thick black mustache, orange-and-black camouflage tactical shirt with rolled sleeves, black tactical pants, heavy black combat boots, arms crossed tough stance, 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 7. `ojol.png` — Bang Ojol / Sopir Logistik
> `Full-body 2D anime game character sprite of an energetic young Indonesian online motorcycle driver, human anime proportions (NOT chibi), glossy bright green open-face helmet with clear visor, vibrant green and black zipped riding jacket, dark jeans, sneakers, thumbs-up friendly pose, 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 8. `engkong.png` — Engkong Lim
> `Full-body 2D anime game character sprite of a dignified elderly Indonesian-Chinese grandfather regular customer, human anime proportions (NOT chibi), neat silver-white hair, round wire glasses, cream beige collared polo shirt, warm grey slacks, brown loafers, holding a wooden walking cane, warm smile, 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 9. `mafia.png` — Mafia Tanah
> `Full-body 2D anime game character sprite of a sleek shady Indonesian land-mafia broker in his 40s, human anime proportions (NOT chibi), slicked-back jet-black hair with one loose front strand, dark tinted sunglasses, charcoal tailored suit, crisp white dress shirt, crimson necktie with gold clip, polished black dress shoes, holding a dark legal folder, 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`

### 10. `ratna.png` — Bu Ratna (Pihak Bank)
> `Full-body 2D anime game character sprite of a sharp professional Indonesian female bank executive in her 40s, human anime proportions (NOT chibi), sleek black hair tied in a neat low nape bun, slim rectangular glasses, tailored navy-blue executive blazer with gold lapel pin over cream collared blouse, matching navy trousers, dark heels, holding a clipboard, 32-bit anime game art style like A Space for the Unbound, crisp dark outline, full body head to toe, isolated on pure solid flat white background #FFFFFF, no floor shadow.`
