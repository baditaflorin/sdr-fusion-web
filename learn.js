// learn.js: Learning mode (backlog item 90). Docs: docs/LEARN.md (the table of every card and its key).
//
// A header button "Learn" switches it on. While it is on, every card gets an (i) button next to its title that opens a short
// plain-language explanation: what the signal is, its band and modulation, how to improve reception, and what to expect with a
// whip antenna indoors. While it is off nothing happens: no scan of the cards, no observer, no extra nodes.
//
// How a card finds its text: key = the card's data-learn attribute if it has one, otherwise the i18n key of its heading
// (the first data-i18n inside its <h2>, which is also the `title` of an ExtUI.card). LEARN_CARDS maps that key to a topic
// (several cards of one signal share one explanation), plus a one-line "this card" note for the secondary cards.
// Topic strings are learn.<topic>.what / .mod / .tips / .expect; the card notes are learn.here.<card key>.
// tests/web/learn-coverage.test.js fails when a card has no entry.
//
// A feature file that adds its own card can add its text without editing this file (it may load before or after this one):
//   (window.SDR_LEARN_QUEUE = window.SDR_LEARN_QUEUE || []).push({
//     cards: { 'foo.h': 'foo', 'foo.table.h': ['foo', 'This card: the table of ...'] },
//     topics: { foo: { what: '...', mod: '...', tips: '...', expect: '...' } } });
//
// The explanations are general background written from public descriptions of the signals (European frequencies); what this app
// itself has been checked on is in its docs, not here. English only: strings.js has no language switch.
'use strict';

const LEARN_TOPICS = {
  sweep: {
    what: "A sweep tunes the dongle across a range of frequencies, a couple of MHz at a time, and draws how much radio energy arrives at each frequency. It is not one signal but a map of the radio spectrum at your place. Each peak is a transmitter: a station, a tower, an aircraft, or your own computer. It shows you where to point the other tools.",
    mod: "No modulation: a power spectrum over the dongle’s range of about 24 to 1766 MHz, 5 to 100 kHz per bin (your choice).",
    tips: "Set the gain so strong stations do not overload the dongle (the Auto button measures it) and weak ones are not lost. Keep the antenna near a window and away from the computer and chargers, which make their own noise. ‘Hide local noise’ drops the dongle’s own fixed spurs. Sweep again at another time of day: some signals only appear then.",
    expect: "With the small whip antenna indoors you will see FM broadcast and digital TV as strong humps, mobile-phone bands as wide blocks, and the airband as thin lines only while someone is talking. Weak signals stay below the noise. The dongle’s own spurs show as thin lines at the same places every time.",
  },
  listen: {
    what: "Listen tunes the dongle to one frequency and turns the radio signal into sound, the way a radio does. You choose the frequency and the mode that matches how the signal is built. The card below it shows the same channel as a live spectrum and a waterfall (strength over time), so you can see a signal before you hear it.",
    mod: "Your choice of mode: WFM (wide FM, broadcast), NFM (narrow FM, voice radios), AM (aviation voice), USB or LSB (single sideband). Audio is 48 kHz.",
    tips: "Match the mode to the signal: FM broadcast is WFM, the 118 to 137 MHz airband is AM, most handheld and amateur voice on VHF and UHF is NFM. Narrow the bandwidth if a neighbouring channel bleeds in. Try automatic gain first; lower the gain if the sound is distorted. Tap the live spectrum to retune on a signal you can see.",
    expect: "FM broadcast is clear. Airband AM is audible only when an aircraft or the tower talks and you are within line of sight, so near an airport. Handheld voice such as PMR446 is short range: you hear it only when someone is within a few km at most.",
  },
  rds: {
    what: "RDS is a small data stream that many FM stations send along with the music: the station name (8 characters), a line of text such as the song or show (up to 64 characters), a programme-type label such as News or Pop, and a code that identifies the station (PI). Your car radio shows it when it displays the station name. This card decodes what a station sends.",
    mod: "FM broadcast, 87.5 to 108 MHz. RDS rides on a 57 kHz subcarrier (three times the 19 kHz stereo pilot) at 1187.5 bit/s.",
    tips: "Pick a station with a strong peak in a sweep; RDS needs a clean signal for 5 to 20 seconds. A gain around 30 dB is a good start, lower if the peak is very strong. Keep the antenna away from the computer. Some stations send no RDS at all, or only a name.",
    expect: "In this project’s own indoor test with the whip (Arad), 3 of 4 strong local stations gave RDS (the weakest one with many bad blocks); the fourth sent none. Weak or distant stations usually fail.",
  },
  census: {
    what: "The census sweeps the whole FM band, then tunes to the strongest stations one by one and reads each one’s RDS. You get a table of what you can receive: frequency, name, station code, type, stereo or mono. The DX log remembers station codes: when the census runs again, any code not seen before is a station that came in from far away.",
    mod: "FM broadcast, 87.5 to 108 MHz; RDS at 1187.5 bit/s on a 57 kHz subcarrier. Up to 40 stations by default, up to about 10 seconds each.",
    tips: "Run it when conditions are good and repeat it. FM stations from hundreds of km away come in during ‘tropo’ (stable, warm weather, often in the evening) and ‘sporadic E’ openings (mostly in summer). An antenna higher up or outdoors adds stations. The first run logs nothing to the DX log, because everything is new.",
    expect: "Your local stations: typically a handful up to a few dozen. The DX log stays empty on an ordinary day; it fills only during an opening.",
  },
  adsb: {
    what: "Airliners and many smaller aircraft carry a transponder that broadcasts, several times a second, who they are, how high, where, how fast and in which direction (ADS-B). Anyone can listen. The card decodes those messages into a live list; with your position set you also get a coverage plot and statistics.",
    mod: "1090 MHz; pulse-position modulation at 1 Mbit/s; 112-bit messages with a 24-bit checksum.",
    tips: "ADS-B travels in a straight line, so height and a clear view matter most: a window facing the flight paths, a balcony, a roof. Gain 40 to 50 dB. A short antenna cut for 1090 MHz (a quarter wave is about 7 cm) beats a long whip. Keep it away from the computer. More aircraft fly by day than at night. A position needs two messages (even and odd), so wait a little.",
    expect: "Indoors with the whip: from none to a few aircraft per minute, depending on how close you are to a flight path, and only those in line of sight. In this project’s indoor test, one aircraft showed up in two minutes.",
  },
  modeac: {
    what: "Before ADS-B, aircraft answered ground radar with simpler replies: Mode A (a four-digit ‘squawk’ code that air traffic control assigns) and Mode C (pressure altitude in 100 ft steps). They carry no aircraft address, so they cannot be matched to a row of the aircraft table. A code is listed once it was heard three times within a minute.",
    mod: "1090 MHz replies to radar questions on 1030 MHz; a pulse code of two framing pulses 20.3 µs apart and up to 12 data pulses on a 1.45 µs grid.",
    tips: "You only hear these when a radar nearby is asking, so the best place is one that is good for ADS-B and within some tens of km of an airport or air-route radar. The same tips as ADS-B apply: height, line of sight, gain 40 to 50 dB.",
    expect: "Often nothing at all. In this project’s indoor test, two codes were heard in one minute, one of them with an altitude.",
  },
  modes: {
    what: "Besides ADS-B, aircraft answer radar questions with longer Mode S replies that carry their altitude, their squawk code and, in ‘Comm-B’ replies, data such as heading and speed. The aircraft address is hidden inside the checksum, so a reply is kept only if that address was already seen in another message. Values guessed from the shape of the data are marked with a question mark.",
    mod: "1090 MHz; the same pulse-position modulation as ADS-B, 1 Mbit/s, 56 or 112 bits.",
    tips: "The same as ADS-B: height, line of sight, gain 40 to 50 dB. Use ‘Add Mode S replies’ in the ADS-B card; it replaces the plain ADS-B listening and the table keeps filling. Leave it running: replies come whenever a radar sweeps an aircraft.",
    expect: "More aircraft than ADS-B alone near an airport, fewer far from radar. In this project’s indoor test: 335 messages in 60 seconds from 2 aircraft.",
  },
  aprs: {
    what: "APRS is a network of radio amateurs in which trackers, weather stations and relay stations (digipeaters) send short packets with a position, a status, a message or the weather. Cars, hikers, balloons and the ISS use it. The card decodes the packets and lists the stations heard.",
    mod: "144.800 MHz in Europe (144.390 MHz in North America); 1200 baud AFSK (1200 and 2200 Hz tones) on narrow FM; AX.25 frames with a 16-bit checksum. The ISS relay uses 145.825 MHz.",
    tips: "At 144.8 MHz the small whip is far too short (a quarter wave is about 52 cm): use a longer rod or a 2 m antenna, as high as you can, away from the computer. Gain 40 dB. Beacons come every few minutes, so listen for at least 10 to 30 minutes. For the ISS use the pass list and a pass that goes high.",
    expect: "Often nothing, or a corrupted frame. In this project’s 45 second indoor test with the whip, two frames with a bad checksum were seen and no valid packet. Decoding has been verified on synthetic signals only.",
  },
  tpms: {
    what: "Every modern car has a pressure sensor in each tyre that sends pressure and temperature by radio to the car’s computer. They are one-way transmitters, so any receiver nearby can hear them. The card decodes four common families (Renault/Dacia, Citroën/Peugeot/Fiat, Ford, Toyota) and lists each sensor’s model, id, pressure and temperature.",
    mod: "433.92 MHz (Europe); FSK at about 19.2 kbaud (52 µs per bit), Manchester-style coding, a checksum per frame.",
    tips: "A sensor sends mostly while the wheel turns (the car above about 20 km/h); some also send about once a minute when parked. So put the antenna by a road or next to a parked car. Gain 40 dB. A short whip suits 433 MHz. Use it on your own car: sensor ids are visible to anyone nearby, which is a known privacy weakness of TPMS.",
    expect: "Nothing at a desk. In this project’s 40 second desk test there was no burst at all, and no real tyre-sensor packet has been received with this app yet. You need a car passing or parked close by, and other makes than the four families are not decoded.",
  },
  sensors: {
    what: "Cheap home sensors, weather stations, door contacts and remote controls send short radio bursts every 30 to 60 seconds. The card recognises a long list of makes (Oregon, LaCrosse, Fine Offset, Bresser, Acurite, Nexus, Prologue, Hideki, Ambient and more) and lists temperature, humidity, wind, rain or switch state for each sensor.",
    mod: "433.92 MHz (mostly on-off keying) or 868.3 MHz (FSK, newer sensors), one frequency at a time; short bursts using pulse-position, pulse-width or Manchester coding.",
    tips: "Choose the frequency your neighbourhood uses and give it a few minutes: each sensor sends only every 30 to 60 seconds. A short whip suits 433 MHz. Keep the antenna away from the computer. Gain 40 dB.",
    expect: "It depends on your neighbours: a sensor is heard only within some tens of metres, through a few walls. In this project’s desk test 433.92 MHz was empty for 60 seconds, and 868 MHz had busy bursts that the rtl_433 decoders could not read. No real sensor has been decoded with this app yet.",
  },
  sonde: {
    what: "Weather services release balloons twice a day that carry a radiosonde: a small radio that measures pressure, temperature and humidity on the way up and reports its GPS position, altitude and battery state once a second. This card finds Vaisala RS41 sondes (a common type), shows where they are and how fast they climb, and keeps a track.",
    mod: "400 to 406 MHz meteorological band (about 403 MHz in Europe); GFSK at 4800 baud; one frame per second.",
    tips: "Many stations launch around 00 and 12 UTC; start listening a little before. The scan visits the band in 150 kHz steps (about two minutes per pass) and stays on a frequency while a sonde is heard. You need a launch site within roughly 100 to 200 km. The whip is a good match for 400 MHz (a quarter wave is about 18 cm); height and a clear horizon help most.",
    expect: "Nothing unless a launch site is near; in this project’s 150 second indoor scan of 400 to 406 MHz, made between launch times, nothing was heard. Near a site, a sonde can be heard for a large part of its flight, strongest when high. Only the RS41 type is decoded.",
  },
  ais: {
    what: "Large ships, and many smaller ones, carry an AIS transponder that broadcasts their name, identity number (MMSI), position, speed, course and destination so that vessels can avoid each other. Anyone can receive it. The card decodes both AIS channels at once and lists the vessels.",
    mod: "161.975 and 162.025 MHz (marine VHF, 25 kHz channels); GMSK at 9600 bit/s; HDLC frames with a checksum.",
    tips: "AIS is line of sight, so it works near coasts, harbours, large rivers and lakes. A quarter wave at 162 MHz is about 46 cm, so the small whip is too short: a marine or 162 MHz antenna, high up, helps a lot. Position messages come every few seconds to every few minutes; names and destinations only every few minutes, so wait.",
    expect: "Inland, often nothing. Near the sea or a busy river: ships within some kilometres, more with height. Not tried on air in this project; decoding is tested on synthetic signals and sample sentences.",
  },
  vdl2: {
    what: "VDL Mode 2 is the digital data link between aircraft and ground stations. It carries ACARS-style text messages such as position reports, company messages and weather requests. The card lists the aircraft and ground-station addresses heard and, where there is ACARS text, the text.",
    mod: "VHF 136.725 to 136.975 MHz in Europe (one capture centred on 136.8 MHz covers them); D8PSK at 31.5 kbit/s (10.5 ksymbol/s), 25 kHz channels.",
    tips: "Use a VHF antenna with a clear view of the sky; a quarter wave at 136 MHz is about 55 cm, so a longer rod than the small whip. Near an airport or under a busy air route is best. Gain 40 dB.",
    expect: "Near an airport, a frame every few seconds. Far from air traffic, little or nothing. In this project’s 4 minute indoor test the decoder found 13 training sequences but no valid frame, so decoding real signals is not verified.",
  },
  sstv: {
    what: "Slow-scan television sends a still picture as sound: each line is a run of audio tones whose pitch tells the brightness. Radio amateurs use it, and the International Space Station transmits SSTV pictures during special events. The card decodes the picture line by line as it arrives and keeps the last 20.",
    mod: "145.800 MHz for the ISS, narrow FM; ISS events use the PD120 or PD180 modes, one picture takes 2 to 3 minutes; the audio is 1200 Hz for sync and 1500 to 2300 Hz for black to white.",
    tips: "ISS SSTV happens only on certain days (announced by the amateur-radio ISS programme): use the pass list, pick a pass that goes high, and start a minute before it rises. A 2 m antenna outdoors with a clear sky is far better than the small whip. Terrestrial SSTV on 144 to 146 and 430 to 440 MHz is occasional.",
    expect: "Very hard indoors with the small whip: expect noise unless the ISS is overhead during an SSTV event, and even then a picture is likely to have gaps. Not tried on air in this project; decoding is tested on synthetic pictures.",
  },
  band: {
    what: "The band monitor steps through the channels of one band again and again, measures how strong each channel is, and keeps up to 24 hours of history, so you can see when a channel is used. It reports new transmitters, ones that vanished and sudden surges, which can mean a propagation opening or local interference.",
    mod: "Not one signal: plans for UHF digital TV, CB, 433 MHz handheld voice, wireless microphones, GPS (1575.42 MHz), FM broadcast and a noise-floor logger. Levels are in dB relative to the dongle’s full scale, not calibrated.",
    tips: "Leave it running for hours in the same place; its judgements start only after a learning period of 30 sweeps and 10 minutes. Do not move the antenna during a run. Pick the plan for the band you care about, and export the CSV to compare with the weather or the time of day.",
    expect: "On a desk the FM and TV plans show real stations as steady bright lines (in this project’s test the TV channels stood 5 to 6 dB over the noise). CB, 433 MHz voice and wireless-microphone plans are quiet most of the time, so ‘no alerts’ is normal.",
  },
  beacon: {
    what: "Radio amateurs run unattended beacons that send their call sign and a location code in Morse code (CW) on fixed frequencies, so anyone can check whether radio waves are travelling far. This card listens to each ticked band in turn, finds keyed carriers, decodes the Morse and logs the call sign and the Maidenhead locator when the text has them.",
    mod: "Beacon sub-bands at 10 m (28.2 to 28.3 MHz), 6 m (50.0 to 50.5), 4 m (70.0 to 70.5), 2 m (144.400 to 144.491) and 70 cm (432.400 to 432.500); an on-off keyed carrier sending slow Morse. The decoded text is only a hint.",
    tips: "A beacon heard only now and then, or from far away, marks a propagation opening (tropospheric ducting, or sporadic E in summer). A better antenna cut for the band matters more than gain. Use a longer listening time per band (up to 5 minutes) to catch the slow repeats.",
    expect: "With a whip you mostly hear local beacons, if any. In this project’s 40 second test on 2 m and 70 cm no beacon was heard.",
  },
  vor: {
    what: "VOR beacons and ILS runway systems are radio navigation aids for pilots. A VOR lets an aircraft find its bearing from the station; an ILS localizer and glide slope guide an aircraft down to a runway. The card measures the signal: for a VOR the radial (the bearing from the station to you), for an ILS the balance of two tones, and the Morse ident that names the station.",
    mod: "VOR 108.00 to 117.95 MHz: AM with a 30 Hz tone plus a 30 Hz FM reference on a 9960 Hz subcarrier. ILS localizer 108.1 to 111.95 MHz and glide slope about 329 to 335 MHz: AM with 90 Hz and 150 Hz tones. Morse ident on a 1020 Hz tone.",
    tips: "Be within tens of km of the station with a view toward it; ILS signals reach only a few tens of km, mostly near the runway. Gain 40 dB. Compare a radial with a station whose position you know before trusting it.",
    expect: "Probably nothing indoors unless you live near an airport. In this project’s scan of 108 to 118 MHz only unmodulated carriers were found and no radial. The method was tested on synthetic signals only.",
  },
  elt: {
    what: "An emergency locator transmitter (ELT) on an aircraft sends a distress signal after a crash. The old analogue kind sends on 121.5 MHz an AM signal whose tone sweeps downward again and again, like a siren. The card listens for that pattern. Cospas-Sarsat satellites stopped processing 121.5 MHz alerts in 2009; modern beacons use 406 MHz.",
    mod: "121.5 MHz, AM; a tone sweeping over about 700 to 1600 Hz, 2 to 4 sweeps per second.",
    tips: "You must be in line of sight of the transmitter, so antenna height matters; gain 40 dB. A detection is a reason to look, not an alarm. A real one is rare: if you really think you hear one, tell the air-traffic or rescue authorities.",
    expect: "Almost always ‘not active’. In this project’s 20 second test only noise was heard.",
  },
  graves: {
    what: "GRAVES is a French space-surveillance radar that sends a steady, unmodulated carrier on 143.050 MHz. You rarely hear it directly from far away, but when a meteor burns up high in the sky its ionised trail reflects the signal for a moment, giving a short echo with a small Doppler shift. The card counts those echoes, a simple way to count meteors.",
    mod: "143.050 MHz; a continuous carrier (CW). An echo lasts from a fraction of a second to many seconds.",
    tips: "A 2 m dipole beats the whip. Listen for hours: the rate is higher in the early morning (the Earth turns into the meteor flow) and during meteor showers. Keep strong local carriers and ignition noise away; the card filters some of them. The first seconds learn the noise.",
    expect: "A few to some tens of echoes per hour in good conditions. In this project’s 7.5 minute test: two candidate echoes, not confirmed by a second receiver.",
  },
  radar: {
    what: "Air-traffic secondary radar asks aircraft transponders ‘who are you?’ on 1030 MHz with pairs of short pulses; aircraft collision-avoidance systems (TCAS) do too. The radar antenna turns once every 4 to 12 seconds, so you hear it only for a moment per turn. The card counts the interrogations by type and measures the antenna’s rotation period.",
    mod: "1030 MHz; pulse pairs whose spacing gives the mode (8 µs Mode A, 17 µs B, 21 µs C, 25 µs D); Mode S questions carry a long data block.",
    tips: "You need a radar within line of sight, usually an airport or air-route radar within some tens of km. Gain around 45 dB and the antenna high. Measuring the rotation needs at least three turns and 40 interrogations.",
    expect: "Possible indoors near an airport: in this project’s test 429 events were counted in 38 seconds at 1030 MHz and none at 1050 MHz, the control.",
  },
  dme: {
    what: "DME ground stations let an aircraft measure its distance: the aircraft sends pairs of pulses and the station answers each with a pair of its own. The card listens for those answers on one frequency, or steps through the whole band to find stations, and reads the Morse ident that names each station.",
    mod: "962 to 1213 MHz; pairs of 3.5 µs pulses 12 µs (X channels) or 30 µs (Y channels) apart, at least 700 pairs a second; a Morse ident every 30 to 40 seconds.",
    tips: "You need a station in line of sight, usually near an airport or on an air route. Be patient: the ident takes up to a minute and the whole-band search about 6 to 7 minutes. Gain around 45 dB, antenna high with a clear view.",
    expect: "Usually nothing indoors: in this project’s whole-band search no station was found.",
  },
  iq: {
    what: "IQ is the raw output of the receiver: two numbers per sample (I and Q) that together hold the complete radio signal in a band, so any decoder can be run on it later. The card records a stretch of it to a file. Use it to keep a rare burst, to compare decoders, or to study a signal at leisure.",
    mod: "Unsigned 8-bit I and Q samples interleaved (the ‘cu8’ format) at the rate you pick, 0.25 to 2.4 million samples per second; 2 bytes per sample, so 1.024 MS/s is about 2 MB per second.",
    tips: "Pick the lowest rate that still covers the signal (a wider window means bigger files); set the gain so the level is high but not clipping; record just long enough. Tune slightly off the signal’s centre to avoid the dongle’s centre spike. Raw recordings can contain things you may not keep or share: follow your local rules.",
    expect: "Recording always works with a dongle; what you capture is only as good as the antenna and gain. A 10 second recording at 1.024 MS/s is about 20 MB.",
  },
  dab: {
    what: "DAB and DAB+ are digital radio. Stations are grouped in ensembles of 10 to 30 programmes sent together on one channel. The card scans the channels, shows the ensembles where it found a station list that passes its checksums (noise never does), and can play DAB+ stations in the browser.",
    mod: "Band III, 174 to 240 MHz (blocks 5A to 13F); OFDM with 1536 carriers in about 1.5 MHz, DQPSK; DAB+ audio is AAC.",
    tips: "DAB needs a fairly strong signal. An antenna cut for Band III (a half-wave dipole is about 70 cm) high up helps. Gain 30 to 45 dB. Find out which blocks your country uses: the ensembles on the air differ, and in some countries they are few.",
    expect: "With the small whip often nothing, and in some countries (Romania among them) few ensembles are on the air. If an ensemble is in range it appears after a few seconds on its block. Decoding was checked on two real recordings from a public project, not on air with this dongle.",
  },
  atis: {
    what: "Most airports repeat a recorded weather message, the ATIS, on a fixed airband frequency all day: wind, visibility, clouds, temperature, pressure and the runway in use. The card tunes it, records one loop and turns it into text with a speech recogniser, then picks out the numbers. Recognition makes mistakes: never use it for flying.",
    mod: "Airband 118 to 137 MHz, AM voice; the message loops about every minute and is updated about hourly or when the weather changes.",
    tips: "You need an airport in line of sight: a window facing it, an outdoor antenna, or being nearby. Use a frequency that really is the ATIS (check the airport chart). 60 to 150 seconds covers one loop. Recognition is better on clear audio, so improve the signal first. The recogniser runs on your own computer by default; if a web service has been configured, the audio is sent there. The browser edition has no recogniser.",
    expect: "Only near an airport (some tens of km at most, with height). Without one in reach there is nothing to transcribe: a recording with too little speech is skipped instead of inventing words. No real airband ATIS has been received with this app yet; the chain was tested on spoken test messages.",
  },
  satpass: {
    what: "This card is not a signal but a calculator. Satellites follow orbits that can be predicted from public ‘element sets’ (TLEs). It tells you when a satellite is above your horizon, where to point, which frequency to tune (corrected for Doppler), and can check an orbit against a beacon you recorded.",
    mod: "No radio signal. Element sets come from Celestrak. The Doppler shift is a few kHz at 137 MHz and roughly three times that at 435 MHz for low orbits.",
    tips: "Enter your position accurately (a few km is enough). Take passes that rise high (above about 30 degrees): they are longer and stronger. Keep the element sets fresh: a copy older than a week gives times that are off by minutes. A clear horizon and a suitable antenna matter more than anything on these cards.",
    expect: "The pass list always works, with or without a dongle. What you hear then depends on your antenna: many passes are low and short.",
  },
  apt: {
    what: "Weather satellites in polar orbit send a live picture of the clouds as a radio signal, line by line, while they fly over. This card turns the analogue APT signal into a picture that grows during the pass. Two views of the same strip are sent side by side (visible light and infrared).",
    mod: "137.100 MHz (NOAA 19), 137.620 MHz (NOAA 15) and 137.9125 MHz (NOAA 18): an FM carrier carrying a 2400 Hz AM subcarrier, two lines per second.",
    tips: "Use a 137 MHz V-dipole (two 53 cm rods at 120 degrees, flat side up) or a quadrifilar helix outdoors with a clear sky. Pick a pass that goes high, start a minute before it rises, gain 30 to 45 dB. Before you build anything, check that a satellite still transmits: NOAA has been retiring these (see docs/APT.md).",
    expect: "With the whip indoors: mostly noise, at best the noisy middle of a high pass. A pass lasts 10 to 15 minutes. If the card only ever shows noise, the satellite may be silent.",
  },
  lrpt: {
    what: "Russian Meteor-M weather satellites send colour pictures of the Earth as a digital signal, which holds up better against noise than the old analogue pictures. The card demodulates it, corrects errors and builds the picture while the satellite flies over.",
    mod: "137.900 MHz (Meteor-M2-3) and 137.100 MHz (Meteor-M2-4) as listed by SatNOGS when this was written (operators move them: check the pass list); QPSK at 72 ksymbol/s with error correction.",
    tips: "Use a V-dipole or a quadrifilar helix outdoors with a clear sky; pick a high pass and start a minute early; gain 30 to 45 dB. Watch ‘Signal lock’ and ‘Frame lock’: a good signal shows four tight dots in the constellation plot.",
    expect: "With the whip: gaps and smeared strips, and only in the middle of a high pass. Nothing from a real satellite has been received with this dongle yet; decoding was checked on one real recording from a public repository (docs/LRPT.md).",
  },
  orbcomm: {
    what: "ORBCOMM satellites send short data packets all the time. The card listens to a 250 kHz window, lists every signal in it, and decodes the packets of the strongest data signal, showing them as bytes with their type named where public descriptions exist. The messages are coded or encrypted and are not read.",
    mod: "137.2 to 137.8 MHz (within 137 to 138); symmetric differential PSK at 4800 bit/s in 12-byte packets.",
    tips: "A satellite is heard only when it is high in the sky, so be patient: passes last 10 to 15 minutes. A V-dipole or helix for 137 MHz, outdoors, helps a lot. Gain 40 dB.",
    expect: "With the whip you hear a satellite only near the top of a good pass, if at all. An empty list is a normal result. Nothing has been heard on air with this dongle yet; the decoder is tested on synthetic signals.",
  },
  iridium: {
    what: "Iridium phones and pagers talk to satellites in very short bursts. The card only counts the bursts and measures their length, level and frequency; it never reads what is in them. It also finds Doppler lines, which show when a satellite is overhead.",
    mod: "1616 to 1626.5 MHz; short bursts of digital phase modulation on 41.667 kHz channels. Globalstar is not covered: it is at 2.48 GHz, above what the dongle can tune.",
    tips: "A patch or L-band antenna (and ideally a low-noise amplifier) makes a big difference at 1.6 GHz. Place it with a clear view of the sky. Run it for several minutes: bursts are short and there are gaps between satellites.",
    expect: "With the whip most bursts are below the noise, so ‘no bursts’ is a normal and honest answer. Nothing has been heard on air with this dongle yet.",
  },
  cubesat: {
    what: "Many small amateur satellites (CubeSats) send their health data (battery, temperatures, sensor values) as short digital packets that anyone can receive. The card decodes AX.25 packets and lists the ones whose checksum is right. What the data bytes mean differs for every satellite and is not interpreted here.",
    mod: "145.8 MHz or 435 to 438 MHz; 1200 baud AFSK, 1200, 2400 or 4800 baud BPSK, or 2400, 4800 or 9600 baud GMSK/GFSK; AX.25 frames with a checksum.",
    tips: "Take the frequency and signal type from the satellite’s own page (for example the SatNOGS database). Start a minute before the pass and use a high one. A small Yagi or turnstile beats the whip by far. Enter the satellite number to tag your packets.",
    expect: "With the whip only the strongest passes, if any. The decoders were tested on made-up signals: ‘Try with a made-up signal’ shows that the decoder works and says nothing about real satellites.",
  },
  cospas: {
    what: "Emergency beacons on ships (EPIRB), aircraft (ELT) and people (PLB) send a short digital message on 406 MHz that satellites relay to rescue services. It holds a 15-character beacon ID, the country, the kind of beacon and, for some beacons, the position. Real beacons are almost never on the air. Do not switch one on for fun, and if you hear a real one, call the rescue centre.",
    mod: "406.0 to 406.1 MHz; phase modulation at 400 bit/s; a burst of about half a second roughly every 50 seconds.",
    tips: "You need a beacon in line of sight and an antenna at least as good as the whip (a quarter wave at 406 MHz is about 18 cm). The card tunes to 406.0525 MHz so the dongle’s centre spike stays off the beacon channels and watches the whole 406.0 to 406.1 MHz band at once.",
    expect: "An empty list is normal. Beacons are tested at set times, and self-test bursts are possible. The decoder was tested on made-up signals.",
  },
  hline: {
    what: "Hydrogen atoms in space emit a very faint radio line at 1420.406 MHz. Radio astronomers use it to map our galaxy: the shift of the line tells how fast the gas moves toward or away from us. This card adds up the spectrum over minutes and lists the lines it finds, with their velocity relative to the Local Standard of Rest. It is a learning tool.",
    mod: "1420.406 MHz (the 21 cm line): a spectral line, not a modulated signal.",
    tips: "A real measurement needs a dish of about 1 m (or a horn), a low-noise amplifier at the feed and a 1420 MHz filter. This dongle has no bias tee, so power the amplifier separately. Point at the Milky Way plane and integrate for minutes. Keep the gain fixed.",
    expect: "Noise. With the whip the dongle’s own noise is hundreds of times stronger than the line; the card says so on purpose.",
  },
  sun: {
    what: "The Sun is a weak radio source too. This card plots the total power in a band against time, in per cent around its middle value. A fixed antenna drifts through the Sun’s direction once a day, and one that sees the Sun clearly shows a hump there.",
    mod: "A band of the dongle around 1.4 GHz: total power, not a signal.",
    tips: "A dish of about 1 m with a low-noise amplifier and filter, pointed so the Sun crosses the beam. Keep the gain fixed.",
    expect: "A whip shows no Sun: the dongle’s own gain drift is larger than what the Sun adds.",
  },
  gnss: {
    what: "GPS satellites transmit timing and orbit data that every GPS receiver uses. The signals are weaker than the receiver’s own noise, so a receiver has to search for each satellite’s code. The card runs such a search and lists the satellites found. It does not compute a position.",
    mod: "GPS L1, 1575.42 MHz; spread spectrum (BPSK with a 1.023 Mchip/s code) carrying 50 bit/s of data.",
    tips: "It needs an active GPS antenna: a patch with its own amplifier powered with 3 to 5 V through the cable. This dongle has no bias tee, so you would need an external one with its own supply. Give the antenna a clear view of the sky.",
    expect: "No satellites with the whip, and the card says so (‘needs an active antenna’).",
  },
  unknown: {
    what: "For a signal nobody has named yet. The logger sits on one frequency, cuts out every burst, measures it (width, modulation type, bit rate, line code), reads the bytes and groups bursts that look alike, so you can tell one device from another.",
    mod: "Any signal at one frequency; sample rate 0.25 to 2.4 MS/s. It recognises on-off keying, 2-FSK, 2- or 4-phase PSK and plain carriers.",
    tips: "Use a sample rate a little above the width of the signal (1.024 MS/s shows about 800 kHz around the frequency). First find the signal with a sweep, then run the logger long enough to catch several bursts. Bursts weaker than about 6 dB over the noise are counted but not read.",
    expect: "At 868.55 MHz a real device (2-FSK, 50 kbaud) was read in this project’s capture. In most places you will see a handful of device bursts, or none.",
  },
  frames: {
    what: "Give it a set of frames from one device (hex bytes, one frame per line) and it works out how they are built: which bytes are a counter, which are constants and which are a checksum (it tries 68 known CRC types, sums and XOR), whether the line code is Manchester or NRZI, and whether the data is whitened.",
    mod: "Any frame data given as hex; no radio is involved.",
    tips: "Give it at least 5 to 10 frames of the same kind from one device. The more the data varies between frames, the better it tells fields apart. Frames from the unknown-signal logger can be pasted straight in.",
    expect: "It works with no antenna at all. A long checksum that fits is almost certainly real, but a short one can fit by luck.",
  },
  modclass: {
    what: "The classifier records one to three seconds of a signal and gives the probability of each modulation class: AM, narrow and wide FM, OOK, FSK, PSK/QAM, OFDM, LoRa, a plain carrier, pulses or noise. It is a guess from 18 measurements of the signal, not a proof.",
    mod: "Any signal at one frequency; 1.024 MS/s for 1 to 3 seconds.",
    tips: "Tune exactly onto the signal and make sure it is transmitting during the recording; use a gain at which it is clearly above the noise. Treat the answer as a hint and confirm it by looking at the spectrum.",
    expect: "Strong, clean signals classify well. A signal outside the classes is still put in one. It was tuned on synthetic signals and a few real captures.",
  },
  lora: {
    what: "LoRa is a long-range, low-power radio used by sensors, LoRaWAN networks, Meshtastic radios and some amateur APRS. The card listens for a few seconds, finds LoRa preambles on the plan’s channels at each spreading factor, decodes header and payload, and counts other short, wide bursts. Payloads are never decrypted.",
    mod: "868 MHz (EU, for example 868.1, 868.3 and 868.5 MHz) or 433 MHz; chirp spread spectrum, usually 125 kHz wide, spreading factors 7 to 12.",
    tips: "A LoRa node sends rarely, so listen longer or repeat; stay near the node. An antenna cut for 868 MHz (a quarter wave is about 8.6 cm) helps. Gain 40 dB.",
    expect: "Often nothing. This receiver has only been checked against its own LoRa generator, not against a real node, and sparse traffic is normal.",
  },
  morse: {
    what: "Morse code (CW) is on-off keying of a tone or a carrier. This decoder reads any Morse signal, not only beacon idents: you give it the frequency and how the signal is keyed (a tone in USB, a keyed carrier, or a tone on FM), and it prints the text and measures the speed in words per minute.",
    mod: "USB: a tone some hundreds of Hz above the frequency; keyed carrier: the carrier itself on and off (offset up to ±4.5 kHz); FM: a tone keyed on an FM carrier. 5 to 60 words per minute.",
    tips: "Leave the offset empty and the first 1.4 seconds find the strongest narrow peak. The dongle is tuned 25 kHz below the frequency you enter to keep the signal away from its centre spike. A strong, steady signal decodes best; fading and noise cause errors.",
    expect: "It works on clean signals, such as a nearby beacon or a navigation ident. Weak signals give wrong letters: read the text as a hint.",
  },
  enocean: {
    what: "EnOcean switches and sensors need no battery: pressing a button, or a tiny solar cell, gives enough energy for one radio telegram. They are used for light switches, window contacts, and temperature and light sensors in buildings. The card decodes the telegrams and lists each sender with what it reported.",
    mod: "868.3 MHz; ASK at 125 kbit/s with 8/12 coding; up to three copies of each telegram.",
    tips: "Press a switch near the antenna and watch the table: a device sends only when it is used. The kind of sensor is shown only when the sender has announced itself (teach-in) or its data fits one profile.",
    expect: "Nothing unless an EnOcean device is used nearby. It has not been heard on air yet (docs/SENSORS2.md); the decoder was checked against another decoder on test files.",
  },
  evohome: {
    what: "Honeywell Evohome heating systems (a controller, radiator valves, room sensors and a boiler relay) talk to each other by radio. The card lists each device and shows temperatures, set points, heat demand and battery state from the messages, and names other messages by their code.",
    mod: "868.3 MHz (Europe); GFSK at about 38.4 kbaud, deviation about 50 kHz; messages every few minutes, a changed set point at once.",
    tips: "Change a set point on a nearby controller to force a message, and give it several minutes. An antenna cut for 868 MHz (a quarter wave is about 8.6 cm) helps.",
    expect: "Only if an Evohome system is within range, and then slowly. It has not been heard on air yet.",
  },
  flarm: {
    what: "Gliders and many light aircraft carry FLARM, a collision-warning device that broadcasts its position about once a second; the Open Glider Network collects these. The card lists the addresses heard and, for the older format, position, altitude, speed and the distance from your home position. The 2024 format is encrypted: it is counted, not shown.",
    mod: "868.2 and 868.4 MHz; GFSK at 100 kbit/s with Manchester coding; a 24-byte payload with a checksum.",
    tips: "You need a gliding site or light-aircraft traffic within a few km: a small antenna hears only a few km. Height and a clear view help. Set your home position (Aircraft tab) to see distance and bearing. Daytime with good soaring weather has the most traffic.",
    expect: "A few kilometres at most with the whip, and nothing unless a glider or light aircraft is near. Positions of aircraft that opt out of tracking are never shown.",
  },
  davis: {
    what: "Davis Vantage weather stations send temperature, humidity, wind and rain from the outdoor unit to the display, hopping between five channels. The card follows a station by its ID, counts missed packets, checks whether the hop order was followed, and shows the latest readings as they arrive.",
    mod: "868 MHz (EU); GFSK at 19.2 kbit/s; 5 hop channels; one 8-byte packet about every 2.5 seconds (the interval depends on the station ID).",
    tips: "A packet comes every few seconds, so a minute is enough when the station is close. One capture covers all five channels when centred on 868.3 MHz. An antenna cut for 868 MHz helps.",
    expect: "Only if a Davis station is within range of your antenna. No Davis station has been heard with this app yet.",
  },
  rclink: {
    what: "Radio-controlled model aircraft and drones use a control link between the pilot’s transmitter and the model. This spotter decodes nothing; it only looks for the pattern of such a link (short wide bursts on a strict fast clock while the link hops between channels) and reports how likely it is.",
    mod: "868 MHz (EU); ExpressLRS-like links use LoRa chirps 500 kHz wide, 25 to 250 packets per second, hopping across about 13 channels 525 kHz apart.",
    tips: "Test it within some metres of the transmitter. The window sees only about 1 MHz of the band, so most hops are missed; another transmitter with bursts on a fixed fast clock looks the same.",
    expect: "Nothing unless a controller is switched on nearby. False alarms are possible, and it was tested on simulated signals only.",
  },
  map: {
    what: "The map puts on one picture what the other tabs have already received: aircraft from ADS-B, APRS stations, radiosondes (with their burst point and landing estimate), ships from AIS, the selected satellite pass, this receiver and range rings. It receives nothing itself: start a decoder first. The flight-path history card shows where aircraft were seen over days.",
    mod: "No radio. Map tiles come from OpenStreetMap over the internet, or, with Offline on, a coastline outline is drawn instead.",
    tips: "Set your receiver position on the Aircraft tab first: the receiver marker and the range rings need it. The tile server sees your internet address and the area you look at; turn Offline on to avoid that. Leave ADS-B running for days to fill the flight-path history: it only counts positions that were really decoded.",
    expect: "Empty until a decoder has heard something. With the whip indoors you will see only what the decoders heard, usually a few aircraft near you and nothing else.",
  },
  retro: {
    what: "Retro-record keeps the newest seconds of raw radio data in memory all the time, like a dashcam. When you notice a burst that is already over, press Save: the last seconds are written as a normal IQ recording that you can open in the Files tab and in the analysis tools. It can also save a clip by itself when the signal jumps up.",
    mod: "Raw IQ at the rate you pick (0.25, 1.024 or 2.4 MS/s) around one frequency; a buffer of 10, 30 or 60 seconds, kept in memory only.",
    tips: "Tune to where you expect the signal and use a rate that covers it. Save as soon as you notice: starting anything else (a scan, listening, a decoder) ends the buffer, and what it held stays only for a few minutes. For leaving it on overnight, use ‘Save by itself’ and a jump threshold above the usual noise; clips beyond the limit replace the oldest automatic ones.",
    expect: "It always works while the dongle is free. What you catch depends on the antenna and the gain: a burst below the noise stays below the noise on the recording. Nothing is written to disk until a save.",
  },
  cells: {
    what: "A mobile network is made of base stations, and each one broadcasts a short ‘this is me’ message to every phone nearby: which operator it belongs to, which area it covers and its cell number. The cell survey reads only that message. For GSM it finds the frequency-correction burst, then the synchronisation burst (which carries the base-station identity code, BSIC), then the system information blocks that carry the country and network codes, the location area and the cell number. For LTE it looks for the two synchronisation signals that give the physical cell id.",
    mod: "GSM 900 and 850 (downlink 925 to 960 MHz and 869 to 894 MHz) and LTE bands 20, 8, 5 and 28. DCS 1800, LTE band 3 and band 7 are above what this dongle can tune (about 1766 MHz) and are listed but not surveyed. It reads nothing but the broadcast identity: no calls, messages, paging or subscriber identities, and nothing ciphered. The samples are analysed in memory and not stored.",
    tips: "Check the law where you are before you use it. Leave the channel empty to sweep a whole band (half a minute to a few minutes). A cell is shown only when its error check passes. The dongle’s own frequency error shifts every reading by the same amount; the Calibration card measures it.",
    expect: "In this project’s test a real GSM 900 recording gave ARFCN 24, BSIC 42, country code 226, network code 05, location area 55700 and cell 47462, with all 16 broadcast blocks passing their check. LTE has only been checked on synthetic signals: the one real LTE recording shows only the top of a carrier, so it gives ‘LTE-like signal, no identity’.",
  },
  calib: {
    what: "Every dongle’s crystal is slightly off, by an amount written in ppm (parts per million): 1 ppm is 100 Hz at 100 MHz and 1 kHz at 1 GHz, and cheap dongles are often 20 to 100 ppm off. Everything you tune is shifted by that much. This card measures the error against two very accurate references, the 19 kHz stereo pilot that FM stereo stations send and the frequency-correction burst of GSM base stations, and changes nothing until you press Apply.",
    mod: "FM broadcast 87.5 to 108 MHz (the 19 kHz pilot gives the sample-clock error) and GSM base stations at 925 to 960 MHz (the correction burst gives the tuner error). The card sends and receives nothing of its own.",
    tips: "Use strong FM stereo stations (leave the field empty to search the band); a station needs a clear pilot. A dongle’s crystal drifts as it warms up, so measure after it has run for a while. A GSM measurement needs a base station in reach. Press Check afterwards: with the correction on, the answer should be near 0. The stored correction is lost when the program restarts.",
    expect: "A dongle can have two different crystals (sample clock and tuner). Then the two numbers differ, and the card says so and refuses to apply one number for both. Stations with a weak or unstable pilot are marked and left out of the result.",
  },
  app: {
    what: "This card is about the app itself, not a radio signal. It tells you whether the page can start without a network (the browser edition on https or localhost), whether a newer version is ready, and which server the app talks to when it runs from your own sdr server. ‘Add to Home Screen’ makes it open full screen like an app.",
    mod: "No radio. The browser edition keeps its files in a service-worker cache; the page served by the sdr server always loads from the server.",
    tips: "On an iPhone: Share, then Add to Home Screen. A newer version waits until you press Reload, and Reload is only available while no job is running. If the server says 401 after a restart, sign in again with the new token.",
    expect: "An iPhone cannot use the dongle directly (no WebUSB): use it as the screen for a computer that runs sdr serve. The offline start does not work on a plain http LAN address.",
  },
};

// card key -> topic, or [topic, 'This card: ...'] for a card that shows only one part of the signal's story
const LEARN_CARDS = {
  'sweep.h': 'sweep',
  'spectrum.h': ['sweep', 'This card: the spectrum of the last sweep. Zoom with the wheel or a pinch, click or tap to pick a frequency; red triangles are signals found, grey ones may be local noise.'],
  'peaks.h': ['sweep', 'This card: the signals the sweep found. SNR is how many dB the signal stands above the noise; the width tells narrow carriers from wide stations.'],
  'listen.h': 'listen',
  'live.h': ['listen', 'This card: a live spectrum (about 480 kHz either side of the frequency) above a waterfall, which shows strength over time. Tap the spectrum to retune.'],
  'rds.h': 'rds',
  'census.h': 'census',
  'census.table.h': ['census', 'This card: one row per FM station found, with its RDS name, programme code (PI), type, signal to noise ratio, stereo or mono, speech or music, alternative frequencies and radio text.'],
  'census.dx.h': ['census', 'This card: the DX log. A programme code appears here the first time it is seen after the first run, which is how a distant station shows up.'],
  'adsb.h': 'adsb',
  'adsb.table.h': ['adsb', 'This card: one row per aircraft heard: address (ICAO), callsign, origin, altitude, position, speed, climb rate, message count and when it was last heard.'],
  'av.alerts.h': ['adsb', 'This card: warnings. Emergency squawk codes (7500, 7600, 7700) and ‘implausible’ alerts when the decoded data cannot be right; those are far more often decoding errors than anything else.'],
  'av.cov.h': ['adsb', 'This card: a polar plot of the farthest position heard in each 10 degree slice around your receiver. Set your position first, and compare antennas or places after the same listening time.'],
  'av.stats.h': ['adsb', 'This card: traffic statistics: how many different aircraft per hour over the last 24 hours, the airlines (from the callsign), the countries of registration (from the address) and the highest altitude seen.'],
  'modeac.h': 'modeac',
  'modes.table.h': 'modes',
  'aprs.h': 'aprs',
  'aprs.table.h': ['aprs', 'This card: the stations heard: call sign, packet type, position, movement, text, how many packets and when.'],
  'tpms.h': 'tpms',
  'tpms.table.h': ['tpms', 'This card: the tyre sensors heard right now: model, id, pressure, temperature, level and how often each transmitted. The list lives in memory and is not saved.'],
  'sens.h': 'sensors',
  'sens.table.h': ['sensors', 'This card: one row per sensor heard (model and id), with its latest values and a small trend line.'],
  'sonde.h': 'sonde',
  'sonde.table.h': ['sonde', 'This card: the sondes heard: serial number, frequency, position, altitude, climb rate, state, battery and a small altitude track.'],
  'ais.h': 'ais',
  'ais.table.h': ['ais', 'This card: the vessels heard: MMSI, name, country, type, position, movement and destination.'],
  'vdl2.h': 'vdl2',
  'vdl2.table.h': ['vdl2', 'This card: the aircraft and ground stations heard: address, kind, registration or flight, frequency, level and when the last frame came.'],
  'vdl2.log.h': ['vdl2', 'This card: the latest frames, newest first. Tick the box to show only frames that carry ACARS text.'],
  'sstv.h': 'sstv',
  'sstv.pics.h': ['sstv', 'This card: the pictures, newest first, growing line by line while they arrive. Rows not received yet are black. Use Save to keep one: only the last 20 are kept, in memory.'],
  'band.h': 'band',
  'band.heat.h': ['band', 'This card: the spectrogram. One row per channel, time runs to the right, bright means well above the noise in that interval. It is saved while the monitor runs and loaded again next time.'],
  'band.alerts.h': ['band', 'This card: what the monitor noticed after its learning period: a new transmitter, one that vanished, a surge of many channels at once, or a rise in level.'],
  'band.table.h': ['band', 'This card: one row per channel: level, how far above the noise (excess), how often it was busy (all time and the last hour) and in which hours.'],
  'beacon.h': 'beacon',
  'beacon.table.h': ['beacon', 'This card: the beacons heard: frequency, call sign, locator, signal-to-noise ratio, Morse speed, when, how often, and the decoded text.'],
  'navaid.h': 'vor',
  'elt.h': 'elt',
  'graves.h': 'graves',
  'radar.h': 'radar',
  'dme.h': 'dme',
  'rec.iq.h': 'iq',
  'rec.list.h': ['iq', 'This card: the recordings you have made: file, type, size, when and details. You can download or delete each one; a deletion cannot be undone.'],
  'dab.h': 'dab',
  'dab.ens.h': ['dab', 'This card: the ensemble and its stations (type, kbit/s, programme type, share of station-list blocks that passed their checksum), the player, and the text a station sends.'],
  'stt.h': 'atis',
  'stt.log.h': ['atis', 'This card: the log of transcribed airport weather, split into runway, wind, visibility, clouds, temperature and dew point, and pressure. Read the text before trusting a number.'],
  'sat.ctl.h': 'satpass',
  'sat.tle.h': ['satpass', 'This card: the orbit data in use and when it was refreshed, plus your own pasted element sets. Older data gives worse times.'],
  'sat.list.h': ['satpass', 'This card: the passes over your place: rise time, highest point, duration and directions. Click one to see it in the sky and as a Doppler curve.'],
  'sat.sky.h': ['satpass', 'This card: the sky plot of the selected pass (where the satellite rises and sets), its position now and the Doppler-corrected frequency to tune.'],
  'sat.dop.h': ['satpass', 'This card: how far the signal moves in frequency during the pass: higher while the satellite comes toward you, lower when it goes away.'],
  'sat.lin.h': ['satpass', 'This card: linear transponders (satellites that relay a whole band of voice or Morse signals): a slider across the passband shows the uplink that matches each downlink frequency.'],
  'sat.fit.h': ['satpass', 'This card: paste time and frequency samples of a steady beacon over one pass; it tells how many seconds the satellite is ahead of or behind the element set, and how far your dongle is off in frequency.'],
  'sat.auto.h': ['satpass', 'This card: arm a pass and the server starts the receiver by itself just before the satellite rises and stops it after it sets. The server must stay on.'],
  'apt.h': 'apt',
  'apt.status.h': ['apt', 'This card: the receiver’s status: line lock, lines received, line quality, carrier, frequency offset, signal to noise ratio and input level.'],
  'apt.file.h': ['apt', 'This card: decode a recording you already have (a WAV of demodulated audio, or an IQ file) the same way.'],
  'apt.pic.h': ['apt', 'This card: the picture, growing line by line while it arrives, with a choice of views: both pictures with the measuring strips, one picture, infrared in temperature colours, false colour, or every line as received.'],
  'lrpt.h': 'lrpt',
  'lrpt.status.h': ['lrpt', 'This card: the receiver’s status: signal lock, frame lock, frequency offset, signal to noise ratio (Es/N0), input level, frames, error correction, picture strips and rows, and a plot of the signal points (four tight dots is good).'],
  'lrpt.pic.h': ['lrpt', 'This card: the picture as its strips arrive. Tick Turn upside down for passes where the satellite flies from south to north, and Stronger contrast if it looks flat.'],
  'lb.o.h': 'orbcomm',
  'lb.o.sig.h': ['orbcomm', 'This card: every signal found in the 250 kHz window with its level and frequency. The strongest data signal is the one that gets decoded.'],
  'lb.o.dop.h': ['orbcomm', 'This card: the signal’s frequency over time. It falls during a pass because the satellite first approaches, then recedes. Green points come from the demodulator, blue ones from the spectrum.'],
  'lb.o.pk.h': ['orbcomm', 'This card: the decoded packets as bytes, with the type named where public descriptions exist. The message content is coded or encrypted and is not read.'],
  'lb.i.h': 'iridium',
  'lb.i.rate.h': ['iridium', 'This card: how many bursts were counted in each 5 seconds.'],
  'lb.i.hist.h': ['iridium', 'This card: where the bursts are, one bar per 41.667 kHz Iridium channel. Doppler and your dongle’s error can move a burst by up to a channel, so it shows where the activity is.'],
  'lb.i.lines.h': ['iridium', 'This card: Doppler lines (bursts that line up on a curve) and the passes found, which show when a satellite is overhead.'],
  'sdat.cub.h': 'cubesat',
  'sdat.exp.h': ['cubesat', 'This card: export your packets as a SiDS file, a CSV file or a hex list. The buttons only create a file on your own computer; sending it anywhere is up to you.'],
  'sdat.cub.frames.h': ['cubesat', 'This card: the packets received: time, type, from, to, kind, content, level and frequency offset.'],
  'sdat.verify.h': ['cubesat', 'This card: what has been checked about these decoders and how (made-up signals, published test values, real captures).'],
  'sdat.cos.h': 'cospas',
  'sdat.cos.bursts.h': ['cospas', 'This card: the beacon messages received: ID, country, kind, position (only some beacon types send one), signal to noise ratio and notes.'],
  'hline.h': 'hline',
  'hline.view.h': ['hline', 'This card: the spectrum around 1420.406 MHz over its baseline, the lines found with their velocity, and the corrections for the Earth’s orbit and rotation and the Sun’s motion.'],
  'sun.h': 'sun',
  'gnss.h': 'gnss',
  'gnss.view.h': ['gnss', 'This card: the satellites found. Only one found in two searches in a row counts as in view.'],
  'unknown.h': 'unknown',
  'unknown.view.h': ['unknown', 'This card: the bursts heard, the groups of bursts that look alike, and the selected burst: click one in the table to see how it was read (line code, preamble, deviation, modulation index).'],
  'frames.h': 'frames',
  'frames.out.h': ['frames', 'This card: the verdict, the checksums that fit (with the chance of a lucky fit), the field map (counter, constant, checksum bytes) and the frames after the line-code transform.'],
  'modclass.h': 'modclass',
  'modclass.out.h': ['modclass', 'This card: the probability of each modulation class.'],
  'lora.h': 'lora',
  'lora.out.h': ['lora', 'This card: LoRa on the air by channel and spreading factor, the frames decoded and the other bursts counted.'],
  'morse.h': 'morse',
  'morse.out.h': ['morse', 'This card: the decoded Morse text and the measured speed.'],
  's2.enocean.h': 'enocean',
  's2.evohome.h': 'evohome',
  's2.flarm.h': 'flarm',
  's2.davis.h': 'davis',
  's2.rclink.h': 'rclink',
  'pwa.h': 'app',
  'map.h': 'map',
  'map.layers.h': ['map', 'This card: which things to draw on the map. Turn a layer off to see the others better.'],
  'map.heat.h': ['map', 'This card: the flight-path history. Every decoded aircraft position is counted in cells of about 1 km, once per aircraft and minute; brighter means more aircraft, so you see your own flight corridors. Filter by height and period.'],
  'cells.h': 'cells',
  'cells.view.h': ['cells', 'This card: every cell heard, one line each (operator, 2G or 4G, signal bars, distance when known). The full technical tables (channel, BSIC, location area, cell number, LTE timing) are folded under Details. Identities only.'],
  'calib.h': 'calib',
  'calib.out.h': ['calib', 'This card: the result. The sample-clock and tuner-clock errors in ppm with their reliability, whether the two clocks agree, what Apply would set, and one row per FM station or GSM base station measured.'],
  'retro.h': 'retro',
  'retro.view.h': ['retro', 'This card: how full the buffer is, the signal level of the last 60 seconds against the noise floor, the Save button and the saved clips.'],
};

const Learn = {
  fields: ['what', 'mod', 'tips', 'expect'],
  topics: LEARN_TOPICS,
  cards: LEARN_CARDS,
  on: false,
  obs: null,
  seq: 0,

  // ---------- data (no DOM; tested in node) ----------
  // the strings for addStrings: learn.<topic>.<field> and learn.here.<card key>
  strings(topics, cards) {
    const o = {};
    Object.keys(topics).forEach((k) => Learn.fields.forEach((f) => { if (topics[k][f]) o['learn.' + k + '.' + f] = topics[k][f]; }));
    Object.keys(cards).forEach((k) => { if (Array.isArray(cards[k])) o['learn.here.' + k] = cards[k][1]; });
    return o;
  },
  // entries other feature files queued (see the header): merged once, never overriding ours
  drain() {
    const q = typeof window !== 'undefined' && window.SDR_LEARN_QUEUE;
    if (!q || !q.length) return;
    q.splice(0).forEach((e) => {
      const topics = {}, cards = {};
      Object.keys(e.topics || {}).forEach((k) => { if (!Learn.topics[k]) topics[k] = Learn.topics[k] = e.topics[k]; });
      Object.keys(e.cards || {}).forEach((k) => { if (!Learn.cards[k]) cards[k] = Learn.cards[k] = e.cards[k]; });
      addStrings(Learn.strings(topics, cards));
    });
  },
  // the key of a card: its data-learn, else the i18n key of its heading; '' for a card without one (the tab selectors)
  keyOf(card) {
    if (card.dataset && card.dataset.learn) return card.dataset.learn;
    const h = Learn.heading(card);
    if (!h) return '';
    if (h.h.dataset && h.h.dataset.i18n) return h.h.dataset.i18n;
    const sp = h.h.querySelector('[data-i18n]');
    return sp && sp.dataset.i18n ? sp.dataset.i18n : '';
  },
  // {topic, here}: here is the string key of the card note, or ''
  lookup(key) {
    Learn.drain();
    const c = Learn.cards[key];
    if (!c) return null;
    const topic = Array.isArray(c) ? c[0] : c;
    if (!Learn.topics[topic]) return null;
    return { topic, here: Array.isArray(c) ? 'learn.here.' + key : '' };
  },

  // ---------- the cards ----------
  // where the title is: a direct <h2> (the button goes into a row with it) or an <h2> inside .card-h (the button goes after it)
  heading(card) {
    for (const ch of card.children) {
      if (ch.tagName === 'H2') return { h: ch, host: card, row: false };
      if (ch.classList && ch.classList.contains('card-h')) { const h = ch.querySelector('h2'); if (h) return { h, host: ch, row: true, wrap: ch }; }
    }
    return null;
  },
  attach(card) {
    if (card.dataset.learnDone) return;
    const key = Learn.keyOf(card), e = key && Learn.lookup(key);
    if (!e) return;
    const hd = Learn.heading(card);
    if (!hd) return;
    const id = 'learn-' + (++Learn.seq);
    const title = hd.h.textContent.trim();
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'learn-i'; btn.textContent = 'i';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id);
    btn.setAttribute('aria-label', t('learn.btn', title)); btn.title = t('learn.btn', title);
    const box = document.createElement('div');
    box.id = id; box.className = 'learn-box'; box.hidden = true;
    box.setAttribute('role', 'region'); box.setAttribute('aria-label', t('learn.region', title));
    btn.addEventListener('click', () => {
      const open = box.hidden;
      if (open && !box.dataset.built) Learn.fill(box, e);
      box.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    let after;
    if (hd.row) { hd.host.insertBefore(btn, hd.h.nextSibling); after = hd.wrap; }
    else {
      const row = document.createElement('div');
      row.className = 'learn-row';
      hd.host.insertBefore(row, hd.h);
      row.appendChild(hd.h); row.appendChild(btn);
      after = row;
    }
    card.insertBefore(box, after.nextSibling);
    card.dataset.learnDone = '1';
  },
  // the text goes in with textContent, on the first opening only
  fill(box, e) {
    const add = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; n.textContent = txt; box.appendChild(n); return n; };
    if (e.here) add('p', 'learn-here', t(e.here));
    // only "what it is" is open; the other three sections and the note are behind a More button (a wall of text tires)
    const dl = document.createElement('dl');
    Learn.fields.forEach((f, i) => {
      const dt = document.createElement('dt'); dt.textContent = t('learn.h.' + f);
      const dd = document.createElement('dd'); dd.textContent = t('learn.' + e.topic + '.' + f);
      if (i > 0) { dt.className = 'learn-more'; dd.className = 'learn-more'; }
      dl.appendChild(dt); dl.appendChild(dd);
    });
    box.appendChild(dl);
    const note = add('p', 'learn-note learn-more', t('learn.note'));
    const more = add('button', 'learn-more-btn', t('learn.more'));
    more.type = 'button'; more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', () => {
      const on = !box.classList.contains('more');
      if (on) box.classList.add('more'); else box.classList.remove('more');
      more.setAttribute('aria-expanded', on ? 'true' : 'false');
      more.textContent = t(on ? 'learn.less' : 'learn.more');
    });
    void note;
    box.dataset.built = '1';
  },
  detach(card) {
    card.querySelectorAll('.learn-i, .learn-box').forEach((n) => n.remove());
    card.querySelectorAll('.learn-row').forEach((row) => {
      const h = row.querySelector('h2');
      if (h) row.parentNode.insertBefore(h, row);
      row.remove();
    });
    delete card.dataset.learnDone;
  },
  start() {
    if (Learn.on) return;
    Learn.on = true;
    document.body.classList.add('learn-on');
    document.querySelectorAll('.card').forEach((c) => Learn.attach(c));
    // cards that a feature adds later (they are children of the two columns)
    Learn.obs = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.nodeType === 1 && n.classList.contains('card')) Learn.attach(n);
    })));
    document.querySelectorAll('.layout > aside, .layout > main').forEach((col) => Learn.obs.observe(col, { childList: true }));
  },
  stop() {
    if (!Learn.on) return;
    Learn.on = false;
    if (Learn.obs) { Learn.obs.disconnect(); Learn.obs = null; }
    document.body.classList.remove('learn-on');
    document.querySelectorAll('.card').forEach((c) => { if (c.dataset.learnDone) Learn.detach(c); });
  },
  set(on) {
    Store.set('learn', on ? '1' : '0');
    const b = document.getElementById('learn-toggle');
    if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) Learn.start(); else Learn.stop();
  },
  init() {
    const right = document.querySelector('#top .hdr-right');
    if (!right) return;
    const b = document.createElement('button');
    b.id = 'learn-toggle'; b.type = 'button'; b.className = 'learn-toggle small';
    b.textContent = t('learn.toggle'); b.title = t('learn.toggle.title');
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => Learn.set(!Learn.on));
    right.insertBefore(b, right.firstChild);
    if (Store.get('learn') === '1') Learn.set(true);
  },
};

addStrings({
  'learn.toggle': 'Learn',
  'learn.toggle.title': 'Learning mode: show an explanation on every card',
  'learn.btn': 'About this card: {0}',
  'learn.region': 'Explanation: {0}',
  'learn.more': 'More: band, tips, what to expect',
  'learn.less': 'Less',
  'learn.h.what': 'What it is',
  'learn.h.mod': 'Band, modulation, rate',
  'learn.h.tips': 'How to improve reception',
  'learn.h.expect': 'With a whip antenna indoors',
  'learn.note': 'General background written from public descriptions of the signals, with the usual European frequencies; yours may differ. What this app has really been checked on is in its docs.',
});
addStrings(Learn.strings(LEARN_TOPICS, LEARN_CARDS));

SDR.onInit.push(() => Learn.init());

if (typeof module !== 'undefined' && module.exports) module.exports = Learn;
