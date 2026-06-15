### Projektin nimi

**MealDart**

*"Arvontakone valitsee ruoan."*

---

## Määrittely Codexille

Tee selainpohjainen, GitHub Pagesissa toimiva peli nimeltä **MealDart**, joka auttaa ruokalistan suunnittelussa pelillistämällä ruoan valinnan.

### Tavoite

Käyttäjä ei selaa listoja vaan käynnistää kevyen arvontakoneen. Peli näyttää painotetun osumapalkin, jossa isomman painon ruoat saavat enemmän tilaa. Osoitin liikkuu vaihtelevalla nopeudella 1–5 sekuntia ja pysähtyy itse. Osuma valitsee ensin pääruoan ja tarvittaessa sen alavaihtoehdon.

Yhdessä istunnossa voi pelata useamman ruoan. Jokaisen valmiin ruoan ainekset kerätään ostoslistaksi, jonka voi kopioida leikepöydälle pelkkinä riveinä.

### Ruokamalli

Ruokadata tallennetaan JSON-muotoiseen hierarkkiseen rakenteeseen.

Esimerkki:

```json
[
  {
    "name": "Makaronilaatikko",
    "weight": 10,
    "ingredients": ["makaroni", "muna", "maito"],
    "children": [
      { "name": "Kana", "weight": 5, "ingredients": ["kanasuikale"] },
      { "name": "Jauheliha", "weight": 10, "ingredients": ["jauhelihapaketti"] },
      { "name": "Kebab", "weight": 2, "ingredients": ["kebablastu"] }
    ]
  },
  {
    "name": "Pinaattikeitto",
    "weight": 2,
    "ingredients": ["pinaattikeitto", "kananmuna"]
  }
]
```

### Pelin logiikka

1. Muodosta tämän vaiheen vaihtoehdoista osumapalkki, jossa jokaisen sektorin leveys perustuu `weight`-arvoon.
2. Käyttäjä käynnistää arvontakoneen.
3. Osoittimen sijainti valitsee pääruoan.
4. Jos ruoalla ei ole lapsia:

   * Lisää ruoka istuntoon.
   * Lisää ruoan `ingredients` ostoslistaan.
5. Jos ruoalla on lapsia:

   * Avaa toinen valintavaihe.
   * Yhdistä lopuksi sekä ylätason että alavalinnan `ingredients`.
6. Näytä lopullinen tulos esimerkiksi:

```text
Makaronilaatikko → Jauheliha
```

7. Anna käyttäjän pelata seuraava ruoka samaan istuntoon.
8. Lopuksi käyttäjä voi kopioida yhdistetyn ostoslistan leikepöydälle muodossa, jossa jokainen raaka-aine on omalla rivillään ilman otsikoita.

### Käyttöliittymä

* Yksi sivu (SPA).
* Keskellä painotettu osumapalkki ja liikkuva osoitin.
* Ensimmäinen näkymä valitsee pääruoan.
* Toinen näkymä valitsee alavaihtoehdon tarvittaessa.
* Lopputulos näytetään selkeästi.
* Istunnon ruoat ja ostoslista näkyvät sivupaneelissa.
* Ostoslistan voi kopioida leikepöydälle.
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
