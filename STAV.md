# Stav projektu a předávka

Stav k 20. 11. 2026. Tento soubor slouží k navázání práce na jiném počítači. Jak je web postavený, popisuje [README.md](README.md).

Repo je veřejné (GitHub Pages), proto tu nejsou osobní kontakty ani interní poznámky. Ty jsou v soukromém repu
`ondrej-kratochvil/osobni`, soubor `korespondence/2026-10-31_marek_drgac_navrhy_webu.md`.

## Kde to běží

- Náhled: https://ondrej-kratochvil.github.io/mriservis-web/ (GitHub Pages, nasazuje workflow `.github/workflows/pages.yml` po pushi do `main`; Settings > Pages > Source = GitHub Actions).
- Varianta B: `/varianta/`, varianta C: `/varianta-c/`, podstránka MRI Pro: `/mri-pro/`.
- Loga ke stažení: `/logo-mri-servis/`, `/logo-mri-pro/` (ZIP i jednotlivé soubory).
- Web zatím **není** na mriservis.cz. `SPUSTENO = false` v `inc/config.php`, takže všude je noindex.

## Lokálně na počítači

```
git clone https://github.com/ondrej-kratochvil/mriservis-web
cd mriservis-web
php -S localhost:8000 router.php        # vývoj
SITE_URL=http://localhost:8000/ php build.php _site   # kontrola statického sestavení
```

## Co je hotové

- Hlavní stránka (návrh A, světlý, oranžová #F89C1D podle nového loga), časová osa služeb (na mobilu svislá), menu skrývatelné na mobilu.
- Tmavá podstránka MRI Pro se 7 snímky aplikace (zvětšení po kliknutí), funkce, postup, časté dotazy.
- Nové logo MRI Servis (dodal Marek 31. 10. 2026 jako JPG/PNG, převedeno do SVG) a nové logo a ikona MRI Pro (návrh Sensio, „› PRO ‹“).
- PHP verze se SEO (title, description, canonical, Open Graph, JSON-LD), robots, sitemap, přesměrování starých HTML adres.
- Výkon a kvalita: styly vložené do stránky, vlastní písma Outfit a Figtree, AVIF a WebP; Lighthouse mobil výkon 96 až 99, přístupnost 100; HTML a CSS bez chyb v Nu validátoru.
- Varianty B (podle revize ChatGPT) a C (podle revize Gemini) k porovnání. Markovi odešly odkazy na všechny tři 31. 10. 2026.

## Rozhodnutí

- Marek vybral světlou variantu A jako hlavní stránku; MRI Pro má tmavou podstránku s víc snímky.
- Která z variant (současná, B, C) bude finální, ještě nepadlo. Řeší se na schůzce 20. 11. 2026.

## Schůzka 20. 11. 2026

Schůzka s Markem a jeho asistentkou k webu (Sensio, místnost 116b, 13:00 až 14:30).
Příprava s otázkami (Google dokument, firemní Disk Ondřeje):
https://docs.google.com/document/d/1C9Tt_VId_mJ8gVXebPn4Qdy-P7BSKWFVg1YNP_BT_2Y/edit

Témata: výběr varianty, doména a hosting, aktivace formuláře, kontakty, fotky, reference, oprávnění,
MRI Pro (cena, časté dotazy), ochrana osobních údajů. Výsledky schůzky po ní doplnit sem a do korespondence.

## Co chybí ke spuštění

| Co | Kde se to projeví | Úkol v Tasks |
|---|---|---|
| Výběr finální varianty | sloučit do `index.php`, varianty smazat z `build.php` | - |
| Doména a hosting (kdo spravuje, PHP ano/ne, www nebo bez) | `PRODUKCNI_URL` v `inc/config.php`, nasazení | #1016 |
| Aktivace FormSubmit: odeslat zkušební poptávku, v info@mriservis.cz kliknout na „Activate Form“ | formulář poptávky | #1016 |
| Kontakty (lidé, role, telefon na poruchy) | `FIRMA` v `inc/config.php`, sekce Kontakt | #1016 |
| Logo ve vektoru od grafika | `assets/img/mriservis-logo*.svg`, `logo-mri-servis/` | #1016 |
| Reference (se souhlasem zákazníků) | `$realizace` ve `varianta/index.php`, galerie v `index.php` | #1017 |
| Fotky realizací v plném rozlišení | `assets/img/` (AVIF + WebP přes `foto()`) | #1018 |
| Cena MRI Pro | `mri-pro.php`, časté dotazy | #1020 |
| Odpovědi do častých dotazů (servis cizích linek, doba nasazení MRI Pro) | `mri-pro.php`, `varianta-c/index.php` | #1016 |
| Oprávnění a certifikace, pokud je firma má | sekce O firmě | #1016 |
| Schválení textu ochrany osobních údajů | `varianta/ochrana-osobnich-udaju.php` | #1016 |

## Spuštění (až bude obsah hotový)

1. Ověřit `PRODUKCNI_URL`, nahrát na hosting vše kromě `_site/`, `.github/`, `build.php`, `router.php`.
2. Zapnout HTTPS, potom v `.htaccess` odkomentovat HSTS.
3. Přepnout `SPUSTENO` na `true`.
4. Zkušební poptávka přes formulář (FormSubmit musí být aktivovaný).
5. Přidat web do Google Search Console, odeslat sitemapu.
