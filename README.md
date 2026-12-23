# Zal daftari

Zalda qaysi mashqdan necha patxot, nechtadan va necha kilo qilganingizni yozib boradigan daftar. Telefonga o'rnatiladi va internetsiz ishlaydi.

- **Mashqlar:** oxirgi marta qachon va necha kiloda qilingani. Yangi mashq rasmidan (55 ta), nomidan, suratga olib yoki o'zingizcha nomlab qo'shiladi.
- **Mashq ichida:** o'tgan safargi raqamlar tayyor turadi, farq va rekord darrov chiqadi. Yozilgan patxotni bosib tuzatasiz.
- **Tarix, Vaznim, Zaxira** bo'limlari.
- Kun soat 4:00 da almashadi: yarim tundan keyingi patxot ham o'sha mashg'ulotga yoziladi.

Yozuvlar telefonning o'zida turadi (localStorage, suratlar IndexedDB'da). Server yo'q. Har kimning daftari o'z telefonida.

## Ishga tushirish

```bash
npm start      # http://localhost:5181
```

```bash
npm test
```

## O'zgartirganda

`index.html`, `css`, `js` yoki `icons` o'zgarsa, `sw.js` dagi `VERSION` ni oshiring, aks holda telefonlar eski nusxani ochaveradi. Yangi fayl qo'shilsa, `SHELL` ro'yxatiga ham yozing.
