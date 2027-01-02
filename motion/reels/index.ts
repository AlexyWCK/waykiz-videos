// Written by the scripts (align.py): do not edit by hand.
import type { Reel, WordsData, ReelConfig } from "../src/context";

import r_2026_11_24_appel_words from "./2026-11-24-appel/words.json";
import r_2026_11_24_appel_config from "./2026-11-24-appel/reel.json";
import r_2026_11_25_avis_astuce_words from "./2026-11-25-avis-astuce/words.json";
import r_2026_11_25_avis_astuce_config from "./2026-11-25-avis-astuce/reel.json";
import r_2026_11_26_devis_oublie_words from "./2026-11-26-devis-oublie/words.json";
import r_2026_11_26_devis_oublie_config from "./2026-11-26-devis-oublie/reel.json";
import r_2026_11_27_relance_devis_plombier_words from "./2026-11-27-relance-devis-plombier/words.json";
import r_2026_11_27_relance_devis_plombier_config from "./2026-11-27-relance-devis-plombier/reel.json";
import r_2026_11_28_appel_words from "./2026-11-28-appel/words.json";
import r_2026_11_28_appel_config from "./2026-11-28-appel/reel.json";
import r_2026_11_29_appel_words from "./2026-11-29-appel/words.json";
import r_2026_11_29_appel_config from "./2026-11-29-appel/reel.json";
import r_2026_11_29_avis_words from "./2026-11-29-avis/words.json";
import r_2026_11_29_avis_config from "./2026-11-29-avis/reel.json";
import r_2026_11_29_reponse_avis_words from "./2026-11-29-reponse-avis/words.json";
import r_2026_11_29_reponse_avis_config from "./2026-11-29-reponse-avis/reel.json";
import r_2026_11_30_appel_2d_words from "./2026-11-30-appel-2d/words.json";
import r_2026_11_30_appel_2d_config from "./2026-11-30-appel-2d/reel.json";
import r_2026_11_30_rdv_words from "./2026-11-30-rdv/words.json";
import r_2026_11_30_rdv_config from "./2026-11-30-rdv/reel.json";
import r_2026_11_30_rdv_perte_words from "./2026-11-30-rdv-perte/words.json";
import r_2026_11_30_rdv_perte_config from "./2026-11-30-rdv-perte/reel.json";
import r_2026_12_01_photo_2d_words from "./2026-12-01-photo-2d/words.json";
import r_2026_12_01_photo_2d_config from "./2026-12-01-photo-2d/reel.json";
import r_2026_12_01_photo_3d_words from "./2026-12-01-photo-3d/words.json";
import r_2026_12_01_photo_3d_config from "./2026-12-01-photo-3d/reel.json";
import r_2026_12_01_photo_chantier_words from "./2026-12-01-photo-chantier/words.json";
import r_2026_12_01_photo_chantier_config from "./2026-12-01-photo-chantier/reel.json";
import r_2026_12_02_devis_2d_words from "./2026-12-02-devis-2d/words.json";
import r_2026_12_02_devis_2d_config from "./2026-12-02-devis-2d/reel.json";
import r_2026_12_02_devis_3d_words from "./2026-12-02-devis-3d/words.json";
import r_2026_12_02_devis_3d_config from "./2026-12-02-devis-3d/reel.json";
import r_2026_12_03_lien_avis_2d_words from "./2026-12-03-lien-avis-2d/words.json";
import r_2026_12_03_lien_avis_2d_config from "./2026-12-03-lien-avis-2d/reel.json";
import r_2026_12_03_lien_avis_3d_words from "./2026-12-03-lien-avis-3d/words.json";
import r_2026_12_03_lien_avis_3d_config from "./2026-12-03-lien-avis-3d/reel.json";
import r_2026_12_04_fiche_quinze_minutes_words from "./2026-12-04-fiche-quinze-minutes/words.json";
import r_2026_12_04_fiche_quinze_minutes_config from "./2026-12-04-fiche-quinze-minutes/reel.json";
import r_2026_12_05_pub_2d_words from "./2026-12-05-pub-2d/words.json";
import r_2026_12_05_pub_2d_config from "./2026-12-05-pub-2d/reel.json";
import r_2026_12_06_devis_dormant_words from "./2026-12-06-devis-dormant/words.json";
import r_2026_12_06_devis_dormant_config from "./2026-12-06-devis-dormant/reel.json";
import r_2026_12_07_rdv_lapin_words from "./2026-12-07-rdv-lapin/words.json";
import r_2026_12_07_rdv_lapin_config from "./2026-12-07-rdv-lapin/reel.json";
import r_2026_12_08_anciens_clients_words from "./2026-12-08-anciens-clients/words.json";
import r_2026_12_08_anciens_clients_config from "./2026-12-08-anciens-clients/reel.json";
import r_2026_12_08_anciens_clients_2d_words from "./2026-12-08-anciens-clients-2d/words.json";
import r_2026_12_08_anciens_clients_2d_config from "./2026-12-08-anciens-clients-2d/reel.json";
import r_2026_12_08_appel_2d_words from "./2026-12-08-appel-2d/words.json";
import r_2026_12_08_appel_2d_config from "./2026-12-08-appel-2d/reel.json";
import r_2026_12_09_samedi_8h_words from "./2026-12-09-samedi-8h/words.json";
import r_2026_12_09_samedi_8h_config from "./2026-12-09-samedi-8h/reel.json";
import r_2026_12_10_relance_devis_words from "./2026-12-10-relance-devis/words.json";
import r_2026_12_10_relance_devis_config from "./2026-12-10-relance-devis/reel.json";
import r_2026_12_10_relance_devis_vs_2d_words from "./2026-12-10-relance-devis-vs-2d/words.json";
import r_2026_12_10_relance_devis_vs_2d_config from "./2026-12-10-relance-devis-vs-2d/reel.json";
import r_2026_12_11_facture_words from "./2026-12-11-facture/words.json";
import r_2026_12_11_facture_config from "./2026-12-11-facture/reel.json";
import r_2026_12_12_appel_2d_words from "./2026-12-12-appel-2d/words.json";
import r_2026_12_12_appel_2d_config from "./2026-12-12-appel-2d/reel.json";
import r_2026_12_12_repondeur_concurrents_words from "./2026-12-12-repondeur-concurrents/words.json";
import r_2026_12_12_repondeur_concurrents_config from "./2026-12-12-repondeur-concurrents/reel.json";
import r_2026_12_13_si_jetais_plombier_words from "./2026-12-13-si-jetais-plombier/words.json";
import r_2026_12_13_si_jetais_plombier_config from "./2026-12-13-si-jetais-plombier/reel.json";
import r_2026_12_14_carnet_words from "./2026-12-14-carnet/words.json";
import r_2026_12_14_carnet_config from "./2026-12-14-carnet/reel.json";
import r_2026_12_15_entretien_words from "./2026-12-15-entretien/words.json";
import r_2026_12_15_entretien_config from "./2026-12-15-entretien/reel.json";
import r_2026_12_16_devis_words from "./2026-12-16-devis/words.json";
import r_2026_12_16_devis_config from "./2026-12-16-devis/reel.json";
import r_2026_12_17_consuel_words from "./2026-12-17-consuel/words.json";
import r_2026_12_17_consuel_config from "./2026-12-17-consuel/reel.json";
import r_2026_12_17_test_numero_plombier_words from "./2026-12-17-test-numero-plombier/words.json";
import r_2026_12_17_test_numero_plombier_config from "./2026-12-17-test-numero-plombier/reel.json";
import r_2026_12_18_avis_note_words from "./2026-12-18-avis-note/words.json";
import r_2026_12_18_avis_note_config from "./2026-12-18-avis-note/reel.json";
import r_2026_12_19_rdv_portail_words from "./2026-12-19-rdv-portail/words.json";
import r_2026_12_19_rdv_portail_config from "./2026-12-19-rdv-portail/reel.json";
import r_2026_12_20_devis_words from "./2026-12-20-devis/words.json";
import r_2026_12_20_devis_config from "./2026-12-20-devis/reel.json";
import r_2026_12_21_site_words from "./2026-12-21-site/words.json";
import r_2026_12_21_site_config from "./2026-12-21-site/reel.json";
import r_2026_12_22_devis_gratuit_words from "./2026-12-22-devis-gratuit/words.json";
import r_2026_12_22_devis_gratuit_config from "./2026-12-22-devis-gratuit/reel.json";
import r_2026_12_23_voisin_words from "./2026-12-23-voisin/words.json";
import r_2026_12_23_voisin_config from "./2026-12-23-voisin/reel.json";
import r_2026_12_24_factures_words from "./2026-12-24-factures/words.json";
import r_2026_12_24_factures_config from "./2026-12-24-factures/reel.json";
import r_2026_12_25_appel_words from "./2026-12-25-appel/words.json";
import r_2026_12_25_appel_config from "./2026-12-25-appel/reel.json";
import r_2026_12_26_secretaire_words from "./2026-12-26-secretaire/words.json";
import r_2026_12_26_secretaire_config from "./2026-12-26-secretaire/reel.json";
import r_2026_12_27_appel_words from "./2026-12-27-appel/words.json";
import r_2026_12_27_appel_config from "./2026-12-27-appel/reel.json";
import r_2026_12_29_geler_words from "./2026-12-29-geler/words.json";
import r_2026_12_29_geler_config from "./2026-12-29-geler/reel.json";
import r_2026_12_30_devis_word_words from "./2026-12-30-devis-word/words.json";
import r_2026_12_30_devis_word_config from "./2026-12-30-devis-word/reel.json";
import r_2026_12_31_avenant_words from "./2026-12-31-avenant/words.json";
import r_2026_12_31_avenant_config from "./2026-12-31-avenant/reel.json";
import r_2027_01_01_admin_words from "./2027-01-01-admin/words.json";
import r_2027_01_01_admin_config from "./2027-01-01-admin/reel.json";
import r_2027_01_02_solde_words from "./2027-01-02-solde/words.json";
import r_2027_01_02_solde_config from "./2027-01-02-solde/reel.json";
import r_2027_01_03_vacances_words from "./2027-01-03-vacances/words.json";
import r_2027_01_03_vacances_config from "./2027-01-03-vacances/reel.json";
import r_2027_01_04_photo_words from "./2027-01-04-photo/words.json";
import r_2027_01_04_photo_config from "./2027-01-04-photo/reel.json";
import r_2027_01_05_depannage_words from "./2027-01-05-depannage/words.json";
import r_2027_01_05_depannage_config from "./2027-01-05-depannage/reel.json";
import r_2027_01_06_lapin_plombier_words from "./2027-01-06-lapin-plombier/words.json";
import r_2027_01_06_lapin_plombier_config from "./2027-01-06-lapin-plombier/reel.json";
import r_2027_01_07_devis_cuisine_words from "./2027-01-07-devis-cuisine/words.json";
import r_2027_01_07_devis_cuisine_config from "./2027-01-07-devis-cuisine/reel.json";
import r_2027_01_08_coup_de_froid_words from "./2027-01-08-coup-de-froid/words.json";
import r_2027_01_08_coup_de_froid_config from "./2027-01-08-coup-de-froid/reel.json";
import r_2d_appel_3_raisons_words from "./2d-appel-3-raisons/words.json";
import r_2d_appel_3_raisons_config from "./2d-appel-3-raisons/reel.json";
import r_2d_reponse_avis_words from "./2d-reponse-avis/words.json";
import r_2d_reponse_avis_config from "./2d-reponse-avis/reel.json";
import r_avis_concurrent_words from "./avis-concurrent/words.json";
import r_avis_concurrent_config from "./avis-concurrent/reel.json";
import r_avis_explique_words from "./avis-explique/words.json";
import r_avis_explique_config from "./avis-explique/reel.json";
import r_chantier_perdu_words from "./chantier-perdu/words.json";
import r_chantier_perdu_config from "./chantier-perdu/reel.json";
import { scenes as r_demo_scenes } from "./demo/scenes";
import r_demo_words from "./demo/words.json";
import r_demo_config from "./demo/reel.json";
import r_devis_22h_words from "./devis-22h/words.json";
import r_devis_22h_config from "./devis-22h/reel.json";
import r_meme_journee_words from "./meme-journee/words.json";
import r_meme_journee_config from "./meme-journee/reel.json";
import r_si_jetais_electricien_words from "./si-jetais-electricien/words.json";
import r_si_jetais_electricien_config from "./si-jetais-electricien/reel.json";
import r_trois_appels_words from "./trois-appels/words.json";
import r_trois_appels_config from "./trois-appels/reel.json";

export const reels: Record<string, Reel> = {
  "2026-11-24-appel": { scenes: {}, words: r_2026_11_24_appel_words as WordsData, config: r_2026_11_24_appel_config as ReelConfig },
  "2026-11-25-avis-astuce": { scenes: {}, words: r_2026_11_25_avis_astuce_words as WordsData, config: r_2026_11_25_avis_astuce_config as ReelConfig },
  "2026-11-26-devis-oublie": { scenes: {}, words: r_2026_11_26_devis_oublie_words as WordsData, config: r_2026_11_26_devis_oublie_config as ReelConfig },
  "2026-11-27-relance-devis-plombier": { scenes: {}, words: r_2026_11_27_relance_devis_plombier_words as WordsData, config: r_2026_11_27_relance_devis_plombier_config as ReelConfig },
  "2026-11-28-appel": { scenes: {}, words: r_2026_11_28_appel_words as WordsData, config: r_2026_11_28_appel_config as ReelConfig },
  "2026-11-29-appel": { scenes: {}, words: r_2026_11_29_appel_words as WordsData, config: r_2026_11_29_appel_config as ReelConfig },
  "2026-11-29-avis": { scenes: {}, words: r_2026_11_29_avis_words as WordsData, config: r_2026_11_29_avis_config as ReelConfig },
  "2026-11-29-reponse-avis": { scenes: {}, words: r_2026_11_29_reponse_avis_words as WordsData, config: r_2026_11_29_reponse_avis_config as ReelConfig },
  "2026-11-30-appel-2d": { scenes: {}, words: r_2026_11_30_appel_2d_words as WordsData, config: r_2026_11_30_appel_2d_config as ReelConfig },
  "2026-11-30-rdv": { scenes: {}, words: r_2026_11_30_rdv_words as WordsData, config: r_2026_11_30_rdv_config as ReelConfig },
  "2026-11-30-rdv-perte": { scenes: {}, words: r_2026_11_30_rdv_perte_words as WordsData, config: r_2026_11_30_rdv_perte_config as ReelConfig },
  "2026-12-01-photo-2d": { scenes: {}, words: r_2026_12_01_photo_2d_words as WordsData, config: r_2026_12_01_photo_2d_config as ReelConfig },
  "2026-12-01-photo-3d": { scenes: {}, words: r_2026_12_01_photo_3d_words as WordsData, config: r_2026_12_01_photo_3d_config as ReelConfig },
  "2026-12-01-photo-chantier": { scenes: {}, words: r_2026_12_01_photo_chantier_words as WordsData, config: r_2026_12_01_photo_chantier_config as ReelConfig },
  "2026-12-02-devis-2d": { scenes: {}, words: r_2026_12_02_devis_2d_words as WordsData, config: r_2026_12_02_devis_2d_config as ReelConfig },
  "2026-12-02-devis-3d": { scenes: {}, words: r_2026_12_02_devis_3d_words as WordsData, config: r_2026_12_02_devis_3d_config as ReelConfig },
  "2026-12-03-lien-avis-2d": { scenes: {}, words: r_2026_12_03_lien_avis_2d_words as WordsData, config: r_2026_12_03_lien_avis_2d_config as ReelConfig },
  "2026-12-03-lien-avis-3d": { scenes: {}, words: r_2026_12_03_lien_avis_3d_words as WordsData, config: r_2026_12_03_lien_avis_3d_config as ReelConfig },
  "2026-12-04-fiche-quinze-minutes": { scenes: {}, words: r_2026_12_04_fiche_quinze_minutes_words as WordsData, config: r_2026_12_04_fiche_quinze_minutes_config as ReelConfig },
  "2026-12-05-pub-2d": { scenes: {}, words: r_2026_12_05_pub_2d_words as WordsData, config: r_2026_12_05_pub_2d_config as ReelConfig },
  "2026-12-06-devis-dormant": { scenes: {}, words: r_2026_12_06_devis_dormant_words as WordsData, config: r_2026_12_06_devis_dormant_config as ReelConfig },
  "2026-12-07-rdv-lapin": { scenes: {}, words: r_2026_12_07_rdv_lapin_words as WordsData, config: r_2026_12_07_rdv_lapin_config as ReelConfig },
  "2026-12-08-anciens-clients": { scenes: {}, words: r_2026_12_08_anciens_clients_words as WordsData, config: r_2026_12_08_anciens_clients_config as ReelConfig },
  "2026-12-08-anciens-clients-2d": { scenes: {}, words: r_2026_12_08_anciens_clients_2d_words as WordsData, config: r_2026_12_08_anciens_clients_2d_config as ReelConfig },
  "2026-12-08-appel-2d": { scenes: {}, words: r_2026_12_08_appel_2d_words as WordsData, config: r_2026_12_08_appel_2d_config as ReelConfig },
  "2026-12-09-samedi-8h": { scenes: {}, words: r_2026_12_09_samedi_8h_words as WordsData, config: r_2026_12_09_samedi_8h_config as ReelConfig },
  "2026-12-10-relance-devis": { scenes: {}, words: r_2026_12_10_relance_devis_words as WordsData, config: r_2026_12_10_relance_devis_config as ReelConfig },
  "2026-12-10-relance-devis-vs-2d": { scenes: {}, words: r_2026_12_10_relance_devis_vs_2d_words as WordsData, config: r_2026_12_10_relance_devis_vs_2d_config as ReelConfig },
  "2026-12-11-facture": { scenes: {}, words: r_2026_12_11_facture_words as WordsData, config: r_2026_12_11_facture_config as ReelConfig },
  "2026-12-12-appel-2d": { scenes: {}, words: r_2026_12_12_appel_2d_words as WordsData, config: r_2026_12_12_appel_2d_config as ReelConfig },
  "2026-12-12-repondeur-concurrents": { scenes: {}, words: r_2026_12_12_repondeur_concurrents_words as WordsData, config: r_2026_12_12_repondeur_concurrents_config as ReelConfig },
  "2026-12-13-si-jetais-plombier": { scenes: {}, words: r_2026_12_13_si_jetais_plombier_words as WordsData, config: r_2026_12_13_si_jetais_plombier_config as ReelConfig },
  "2026-12-14-carnet": { scenes: {}, words: r_2026_12_14_carnet_words as WordsData, config: r_2026_12_14_carnet_config as ReelConfig },
  "2026-12-15-entretien": { scenes: {}, words: r_2026_12_15_entretien_words as WordsData, config: r_2026_12_15_entretien_config as ReelConfig },
  "2026-12-16-devis": { scenes: {}, words: r_2026_12_16_devis_words as WordsData, config: r_2026_12_16_devis_config as ReelConfig },
  "2026-12-17-consuel": { scenes: {}, words: r_2026_12_17_consuel_words as WordsData, config: r_2026_12_17_consuel_config as ReelConfig },
  "2026-12-17-test-numero-plombier": { scenes: {}, words: r_2026_12_17_test_numero_plombier_words as WordsData, config: r_2026_12_17_test_numero_plombier_config as ReelConfig },
  "2026-12-18-avis-note": { scenes: {}, words: r_2026_12_18_avis_note_words as WordsData, config: r_2026_12_18_avis_note_config as ReelConfig },
  "2026-12-19-rdv-portail": { scenes: {}, words: r_2026_12_19_rdv_portail_words as WordsData, config: r_2026_12_19_rdv_portail_config as ReelConfig },
  "2026-12-20-devis": { scenes: {}, words: r_2026_12_20_devis_words as WordsData, config: r_2026_12_20_devis_config as ReelConfig },
  "2026-12-21-site": { scenes: {}, words: r_2026_12_21_site_words as WordsData, config: r_2026_12_21_site_config as ReelConfig },
  "2026-12-22-devis-gratuit": { scenes: {}, words: r_2026_12_22_devis_gratuit_words as WordsData, config: r_2026_12_22_devis_gratuit_config as ReelConfig },
  "2026-12-23-voisin": { scenes: {}, words: r_2026_12_23_voisin_words as WordsData, config: r_2026_12_23_voisin_config as ReelConfig },
  "2026-12-24-factures": { scenes: {}, words: r_2026_12_24_factures_words as WordsData, config: r_2026_12_24_factures_config as ReelConfig },
  "2026-12-25-appel": { scenes: {}, words: r_2026_12_25_appel_words as WordsData, config: r_2026_12_25_appel_config as ReelConfig },
  "2026-12-26-secretaire": { scenes: {}, words: r_2026_12_26_secretaire_words as WordsData, config: r_2026_12_26_secretaire_config as ReelConfig },
  "2026-12-27-appel": { scenes: {}, words: r_2026_12_27_appel_words as WordsData, config: r_2026_12_27_appel_config as ReelConfig },
  "2026-12-29-geler": { scenes: {}, words: r_2026_12_29_geler_words as WordsData, config: r_2026_12_29_geler_config as ReelConfig },
  "2026-12-30-devis-word": { scenes: {}, words: r_2026_12_30_devis_word_words as WordsData, config: r_2026_12_30_devis_word_config as ReelConfig },
  "2026-12-31-avenant": { scenes: {}, words: r_2026_12_31_avenant_words as WordsData, config: r_2026_12_31_avenant_config as ReelConfig },
  "2027-01-01-admin": { scenes: {}, words: r_2027_01_01_admin_words as WordsData, config: r_2027_01_01_admin_config as ReelConfig },
  "2027-01-02-solde": { scenes: {}, words: r_2027_01_02_solde_words as WordsData, config: r_2027_01_02_solde_config as ReelConfig },
  "2027-01-03-vacances": { scenes: {}, words: r_2027_01_03_vacances_words as WordsData, config: r_2027_01_03_vacances_config as ReelConfig },
  "2027-01-04-photo": { scenes: {}, words: r_2027_01_04_photo_words as WordsData, config: r_2027_01_04_photo_config as ReelConfig },
  "2027-01-05-depannage": { scenes: {}, words: r_2027_01_05_depannage_words as WordsData, config: r_2027_01_05_depannage_config as ReelConfig },
  "2027-01-06-lapin-plombier": { scenes: {}, words: r_2027_01_06_lapin_plombier_words as WordsData, config: r_2027_01_06_lapin_plombier_config as ReelConfig },
  "2027-01-07-devis-cuisine": { scenes: {}, words: r_2027_01_07_devis_cuisine_words as WordsData, config: r_2027_01_07_devis_cuisine_config as ReelConfig },
  "2027-01-08-coup-de-froid": { scenes: {}, words: r_2027_01_08_coup_de_froid_words as WordsData, config: r_2027_01_08_coup_de_froid_config as ReelConfig },
  "2d-appel-3-raisons": { scenes: {}, words: r_2d_appel_3_raisons_words as WordsData, config: r_2d_appel_3_raisons_config as ReelConfig },
  "2d-reponse-avis": { scenes: {}, words: r_2d_reponse_avis_words as WordsData, config: r_2d_reponse_avis_config as ReelConfig },
  "avis-concurrent": { scenes: {}, words: r_avis_concurrent_words as WordsData, config: r_avis_concurrent_config as ReelConfig },
  "avis-explique": { scenes: {}, words: r_avis_explique_words as WordsData, config: r_avis_explique_config as ReelConfig },
  "chantier-perdu": { scenes: {}, words: r_chantier_perdu_words as WordsData, config: r_chantier_perdu_config as ReelConfig },
  "demo": { scenes: r_demo_scenes, words: r_demo_words as WordsData, config: r_demo_config as ReelConfig },
  "devis-22h": { scenes: {}, words: r_devis_22h_words as WordsData, config: r_devis_22h_config as ReelConfig },
  "meme-journee": { scenes: {}, words: r_meme_journee_words as WordsData, config: r_meme_journee_config as ReelConfig },
  "si-jetais-electricien": { scenes: {}, words: r_si_jetais_electricien_words as WordsData, config: r_si_jetais_electricien_config as ReelConfig },
  "trois-appels": { scenes: {}, words: r_trois_appels_words as WordsData, config: r_trois_appels_config as ReelConfig },
};
