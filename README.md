### Projektin nimi

**MealDart**

*"Heitä tikka, saat ruoan."*

---

## Määrittely Codexille

Tee selainpohjainen, GitHub Pagesissa toimiva peli nimeltä **MealDart**, joka auttaa ruokalistan suunnittelussa pelillistämällä ruoan valinnan.

### Tavoite

Käyttäjä ei selaa listoja vaan "heittää tikkaa" tai pyöräyttää rulettia. Peli arpoo ensin pääruoan ja tarvittaessa sen alavaihtoehdon.

### Ruokamalli

Ruokadata tallennetaan JSON-muotoiseen hierarkkiseen rakenteeseen.

Esimerkki:

```json
[
  {
    "name": "Makaronilaatikko",
    "weight": 10,
    "children": [
      { "name": "Kana", "weight": 5 },
      { "name": "Jauheliha", "weight": 10 },
      { "name": "Kebab", "weight": 2 }
    ]
  },
  {
    "name": "Pinaattikeitto",
    "weight": 2
  }
]
```

### Pelin logiikka

1. Arvo pääruoka painotetulla satunnaisvalinnalla (`weight`).
2. Jos ruoalla ei ole lapsia:

   * Näytä lopputulos.
3. Jos ruoalla on lapsia:

   * Avaa toinen valintavaihe.
   * Arvo alavaihtoehto sen omien painojen mukaan.
4. Näytä lopullinen tulos esimerkiksi:

```text
Makaronilaatikko → Jauheliha
```

### Käyttöliittymä

* Yksi sivu (SPA).
* Keskellä suuri "Heitä tikka" / "Spin" -painike.
* Ensimmäinen näkymä valitsee pääruoan.
* Toinen näkymä valitsee alavaihtoehdon tarvittaessa.
* Lopputulos näytetään selkeästi.
* Kevyt animaatio (ruletti tai pyörivä valitsin).
* Ei backendia.

### Tekniset vaatimukset

* Pelkkä HTML + CSS + JavaScript.
* Kaikki data JSON-tiedostossa.
* Julkaistavissa GitHub Pagesiin.
* Ei ulkoisia palveluita.
* Koodi pidetään mahdollisimman yksinkertaisena.

### Paikallinen testaus

Peli toimii GitHub Pagesissa suoraan. Paikallisesti helpoin tapa on käynnistää pieni staattinen palvelin projektikansiossa:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Sen jälkeen avaa:

```text
http://127.0.0.1:4173/
```

Jos `index.html` avataan suoraan tiedostona, selain voi estää `foods.json`-tiedoston lataamisen CORS-/origin-säännöillä. Sitä varten pelissä on sisäinen fallback-data, jotta nopea tiedostoavauskin toimii testimielessä.

### Mahdolliset jatko-ominaisuudet

* Ruoan muokkaus selaimessa.
* Ruokien lisäys ja poisto.
* Viikon ruokalistan generointi (5–7 päivää).
* Cooldown-järjestelmä, joka pienentää äskettäin syötyjen ruokien painoa.
* "Reroll"-toiminto, jolla käyttäjä voi vaihtaa yhden arvonnan tuloksen.
* Ruokakategoriat (keitot, laatikot, pastat, tortillat jne.).
