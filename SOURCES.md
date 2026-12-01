# TravelLens AI — data provenance

The complete user-supplied dataset in `pasted_content_2.txt` is now the application’s default database. All 15 IDs, names, areas, supplied admission descriptions, estimated durations, environment classifications, proposed categories, cautions and source URLs were converted into `client/src/features/travel/dublin.json`. A downloadable copy is served at `/dublin-dataset.json`. The supplied dataset date is **1 December 2026**. It is not represented as an independent verification date.

The first attachment was a product brief and did not include the referenced JSON. Before the second attachment arrived, exactly three fallback destinations were checked against official sources. Once the supplied dataset arrived, no further destination research was performed. The fallback Book of Kells record is not in the active database. Source checks already completed for the National Gallery and Botanic Gardens were retained for their documented opening information and cautions; their visit durations are the user-supplied 90-minute estimates.

## Source handling

Supplied links are preserved verbatim in the JSON and are clickable in the interface. Most records are labelled **Pre-researched · 1 Dec 2026**, with independent verification unavailable. The Gallery and Gardens show an independent source-check date of 1 December 2026. Official links already checked:

- National Gallery visitor guide: https://www.nationalgallery.ie/visit-us/visitor-guide
- National Gallery opening hours: https://www.nationalgallery.ie/visit-us/opening-hours
- Botanic Gardens visitor information: https://www.botanicgardens.ie/glasnevin/
- Botanic Gardens opening hours: https://www.botanicgardens.ie/glasnevin/opening-hours/

Dublin Castle and Chester Beatty remain closed in the planning data according to the supplied reports. These are not claimed to be live-verified closures. They remain excluded after December until reopening is confirmed, rather than automatically inventing a reopening date.

Temple Bar District is free to explore, but optional venue expenses are variable. The qualitative review note concerns **The Temple Bar Pub only**, never the whole district. No numerical sentiment score is derived from it. Review sentiment is null for all records and excluded from scoring.

## Images

No additional destination imagery research was performed after receiving the supplied dataset. Where no photograph was supplied or already available, cards use clearly labelled decorative illustrations, never substitute photographs of another place.

Dublin hero: Go Next, search image result 6, “Dublin under colorful evening sky, with iconic Ha'penny Bridge spanning over Liffey River”. Stored as `/images/dublin.jpg`.

National Gallery: Heneghan Peng Architects / Marie-Louise Halpenny, Divisare, stored as `/images/gallery.jpg`.

Botanic Gardens: The Merrion Hotel, “A Day Out at The National Botanic Gardens”, stored as `/images/botanic.jpg`.

## Estimates and unavailable facts

All supplied visit durations are estimates. Meals use a €12 per active day planning allowance; transport uses an explicitly estimated daily allowance based on mode, not a verified fare. Transfers use conservative allowances with extra time for suburban-area changes; they are not measured routes. Actual costs and journey times can differ. Unknown admission prices are not free and are omitted from automatic budget planning; users can manually add them with an incomplete-total warning.

Verified attraction coordinates were not supplied, so the optional interactive map is intentionally omitted. Open-Meteo geocoding locates Dublin for a city-level forecast only. Opening hours are unknown for most destinations, and suggested itinerary times are explicitly provisional. There are no fabricated reviews, public ratings, crowd counts, map pins or automation execution history.


## Destination photographs

Each destination uses a unique photograph verified against its Wikimedia Commons file page. The application stores the durable `Special:FilePath` URL in `image`, the file-page URL in `imageSource`, the creator in `imageCredit`, the license in `imageLicense`, and destination-specific alt text in `imageAlt`. The UI discloses the creator, license, and source link in attraction details.

- **Howth Cliff Path Loop** — Giuseppe Milo, “Howth Cliff Path Dublin Ireland Travel Photography (206945677),” [file page](https://commons.wikimedia.org/wiki/File:Howth_Cliff_Path_Dublin_Ireland_Travel_Photography_%28206945677%29.jpeg), CC BY 3.0, [license](https://creativecommons.org/licenses/by/3.0/).
- **National Gallery of Ireland** — DubhEire, “National Gallery of Ireland Millennium wing outside,” [file page](https://commons.wikimedia.org/wiki/File:National_Gallery_of_Ireland_Millennium_wing_outside.jpg), CC0 1.0.
- **National Museum – Archaeology** — Osama Shukir Muhammed Amin FRCP(Glasg) / Neuroforever, “Interior of the National Museum of Ireland-Archaeology at Kildare Street, Dublin 2, Ireland,” [file page](https://commons.wikimedia.org/wiki/File:Interior_of_the_National_Museum_of_Ireland-Archaeology_at_Kildare_Street,_Dublin_2,_Ireland.jpg), CC BY-SA 4.0, [license](https://creativecommons.org/licenses/by-sa/4.0/).
- **National Botanic Gardens** — William Murphy, “Glasshouse of Botanic Gardens Glasnevin,” [file page](https://commons.wikimedia.org/wiki/File:Glasshouse_of_Botanic_Gardens_Glasnevin_-147537_%2846618426011%29.jpg), CC BY-SA 2.0, [license](https://creativecommons.org/licenses/by-sa/2.0/).
- **Phoenix Park** — James Emmans, “Woodland Area Phoenix Park Dublin,” [file page](https://commons.wikimedia.org/wiki/File:Woodland_Area_Phoenix_Park_Dublin_-_geograph.org.uk_-_4687088.jpg), CC BY-SA 2.0, [license](https://creativecommons.org/licenses/by-sa/2.0/).
- **People's Flower Gardens** — William Murphy, “Phoenix Park - Dublin (Ireland) (7909344158),” [file page](https://commons.wikimedia.org/wiki/File:Phoenix_Park_-_Dublin_%28Ireland%29_%287909344158%29.jpg), CC BY-SA 2.0, [license](https://creativecommons.org/licenses/by-sa/2.0/).
- **St Stephen's Green** — Dronepicr, edited by King of Hearts, “Dublin Stephen's Green-44 edit,” [file page](https://commons.wikimedia.org/wiki/File:Dublin_Stephen%27s_Green-44_edit.jpg), CC BY 3.0, [license](https://creativecommons.org/licenses/by/3.0/).
- **Donabate–Portrane Cliff Walk** — Dwellings, “Lambay from donabate portrane,” [file page](https://commons.wikimedia.org/wiki/File:Lambay_from_donabate_portrane.jpg), CC BY-SA 3.0, [license](https://creativecommons.org/licenses/by-sa/3.0/).
- **Malahide Beach** — Nicolas Raymond / freestock.ca, “Malahide Beach - HDR (8431235405),” [file page](https://commons.wikimedia.org/wiki/File:Malahide_Beach_-_HDR_%288431235405%29.jpg), CC BY 2.0, [license](https://creativecommons.org/licenses/by/2.0/).
- **Portmarnock Beach** — Bonners2, “Portmarnock Pano,” [file page](https://commons.wikimedia.org/wiki/File:Portmarnock_Pano.jpg), CC BY 3.0, [license](https://creativecommons.org/licenses/by/3.0/).
- **Skerries Coastal Walk** — Joy Stovall / Joyous!, improved by Ww2censor, “Harbor at Skerries, Ireland,” [file page](https://commons.wikimedia.org/wiki/File:Harbor_at_Skerries,_Ireland.JPG), CC BY-SA 3.0, [license](https://creativecommons.org/licenses/by-sa/3.0/).
- **Kilmainham Gaol** — Adam Jones / Domdomegg, “Kilmainham Gaol Entrance with tourists,” [file page](https://commons.wikimedia.org/wiki/File:Kilmainham_Gaol_Entrance_with_tourists.jpg), CC BY 4.0, [license](https://creativecommons.org/licenses/by/4.0/).
- **Temple Bar District** — Oliver Gargan, “Dublin City Temple Bar,” [file page](https://commons.wikimedia.org/wiki/File:Dublin_City_Temple_Bar.jpg), CC BY-SA 4.0, [license](https://creativecommons.org/licenses/by-sa/4.0/).
- **Dublin Castle** — William Murphy, “Dublin Castle's Upper Castle Yard,” [file page](https://commons.wikimedia.org/wiki/File:Dublin_Castle%27s_Upper_Castle_Yard.jpg), CC BY-SA 2.0, [license](https://creativecommons.org/licenses/by-sa/2.0/).
- **Chester Beatty** — PersianDutchNetwork, “Chester Beatty Museum - Library - Dublin 2019,” [file page](https://commons.wikimedia.org/wiki/File:Chester_Beatty_Museum_-_Library_-_Dublin_2019.jpg), CC BY-SA 4.0, [license](https://creativecommons.org/licenses/by-sa/4.0/).

All photographs are shown in responsive 16:9 frames. Cropping is disclosed by the dataset image note; where a source has a ShareAlike license, any adapted derivative must retain compatible licensing.
