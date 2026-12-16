import * as migration_20261202_150619_initial from './20261202_150619_initial'
import * as migration_20261203_052104_blob_object_key from './20261203_052104_blob_object_key'
import * as migration_20261203_052204_blob_prefix from './20261203_052204_blob_prefix'
import * as migration_20261203_072613_expected_attendance from './20261203_072613_expected_attendance'
import * as migration_20261203_083218_rsvp_cancellations from './20261203_083218_rsvp_cancellations'
import * as migration_20261203_094702_safe_deletes from './20261203_094702_safe_deletes'
import * as migration_20261203_103743_featured_home_copy_guide_pdf from './20261203_103743_featured_home_copy_guide_pdf'
import * as migration_20261203_115820_clear_seeded_guide_why from './20261203_115820_clear_seeded_guide_why'
import * as migration_20261204_042612_gallery_highlight_media_sizes from './20261204_042612_gallery_highlight_media_sizes'
import * as migration_20261204_042640_drop_gallery_size from './20261204_042640_drop_gallery_size'
import * as migration_20261204_050609_gallery_aspect_ratio from './20261204_050609_gallery_aspect_ratio'
import * as migration_20261204_052740_gallery_load_more from './20261204_052740_gallery_load_more'
import * as migration_20261204_064013_company_address_social from './20261204_064013_company_address_social'
import * as migration_20261204_072858_banners from './20261204_072858_banners'
import * as migration_20261204_074211_drop_sponsor_ad_fields from './20261204_074211_drop_sponsor_ad_fields'
import * as migration_20261204_101814_banner_weight from './20261204_101814_banner_weight'
import * as migration_20261204_101815_drop_banner_targeting from './20261204_101815_drop_banner_targeting'
import * as migration_20261206_152824_localization from './20261206_152824_localization'
import * as migration_20261207_074142_phase3_lead_locales from './20261207_074142_phase3_lead_locales'
import * as migration_20261207_082223_phase3_optin_consent_skipped_emails from './20261207_082223_phase3_optin_consent_skipped_emails'
import * as migration_20261208_045255_home_banners from './20261208_045255_home_banners'
import * as migration_20261208_065354_homepage_banner_in_home_settings from './20261208_065354_homepage_banner_in_home_settings'
import * as migration_20261208_075545_homepage_banner_localization from './20261208_075545_homepage_banner_localization'
import * as migration_20261209_081058_event_import_schema from './20261209_081058_event_import_schema'
import * as migration_20261209_090320_segment_show_on_homepage from './20261209_090320_segment_show_on_homepage'
import * as migration_20261209_101500_import_schema_localization from './20261209_101500_import_schema_localization'
import * as migration_20261210_051354_site_settings_show_undated_events from './20261210_051354_site_settings_show_undated_events'
import * as migration_20261211_041918_navigation_footer from './20261211_041918_navigation_footer'
import * as migration_20261211_045335_run_event_block from './20261211_045335_run_event_block'
import * as migration_20261211_052637_run_event_actions from './20261211_052637_run_event_actions'
import * as migration_20261214_051326_form_pages from './20261214_051326_form_pages'
import * as migration_20261214_053838_hubspot_forms from './20261214_053838_hubspot_forms'
import * as migration_20261214_063451_event_guide from './20261214_063451_event_guide'
import * as migration_20261214_084550_footer_text_to_navigation from './20261214_084550_footer_text_to_navigation'
import * as migration_20261215_103619_text_ad_logo from './20261215_103619_text_ad_logo'
import * as migration_20261215_104457_text_ad_logo_size from './20261215_104457_text_ad_logo_size'
import * as migration_20261215_105515_text_ad_logo_image_size from './20261215_105515_text_ad_logo_image_size'
import * as migration_20261216_072248_site_pages from './20261216_072248_site_pages'
import * as migration_20261216_073600_drop_site_pages from './20261216_073600_drop_site_pages'

export const migrations = [
  {
    up: migration_20261202_150619_initial.up,
    down: migration_20261202_150619_initial.down,
    name: '20261202_150619_initial',
  },
  {
    up: migration_20261203_052104_blob_object_key.up,
    down: migration_20261203_052104_blob_object_key.down,
    name: '20261203_052104_blob_object_key',
  },
  {
    up: migration_20261203_052204_blob_prefix.up,
    down: migration_20261203_052204_blob_prefix.down,
    name: '20261203_052204_blob_prefix',
  },
  {
    up: migration_20261203_072613_expected_attendance.up,
    down: migration_20261203_072613_expected_attendance.down,
    name: '20261203_072613_expected_attendance',
  },
  {
    up: migration_20261203_083218_rsvp_cancellations.up,
    down: migration_20261203_083218_rsvp_cancellations.down,
    name: '20261203_083218_rsvp_cancellations',
  },
  {
    up: migration_20261203_094702_safe_deletes.up,
    down: migration_20261203_094702_safe_deletes.down,
    name: '20261203_094702_safe_deletes',
  },
  {
    up: migration_20261203_103743_featured_home_copy_guide_pdf.up,
    down: migration_20261203_103743_featured_home_copy_guide_pdf.down,
    name: '20261203_103743_featured_home_copy_guide_pdf',
  },
  {
    up: migration_20261203_115820_clear_seeded_guide_why.up,
    down: migration_20261203_115820_clear_seeded_guide_why.down,
    name: '20261203_115820_clear_seeded_guide_why',
  },
  {
    up: migration_20261204_042612_gallery_highlight_media_sizes.up,
    down: migration_20261204_042612_gallery_highlight_media_sizes.down,
    name: '20261204_042612_gallery_highlight_media_sizes',
  },
  {
    up: migration_20261204_042640_drop_gallery_size.up,
    down: migration_20261204_042640_drop_gallery_size.down,
    name: '20261204_042640_drop_gallery_size',
  },
  {
    up: migration_20261204_050609_gallery_aspect_ratio.up,
    down: migration_20261204_050609_gallery_aspect_ratio.down,
    name: '20261204_050609_gallery_aspect_ratio',
  },
  {
    up: migration_20261204_052740_gallery_load_more.up,
    down: migration_20261204_052740_gallery_load_more.down,
    name: '20261204_052740_gallery_load_more',
  },
  {
    up: migration_20261204_064013_company_address_social.up,
    down: migration_20261204_064013_company_address_social.down,
    name: '20261204_064013_company_address_social',
  },
  {
    up: migration_20261204_072858_banners.up,
    down: migration_20261204_072858_banners.down,
    name: '20261204_072858_banners',
  },
  {
    up: migration_20261204_074211_drop_sponsor_ad_fields.up,
    down: migration_20261204_074211_drop_sponsor_ad_fields.down,
    name: '20261204_074211_drop_sponsor_ad_fields',
  },
  {
    up: migration_20261204_101814_banner_weight.up,
    down: migration_20261204_101814_banner_weight.down,
    name: '20261204_101814_banner_weight',
  },
  {
    up: migration_20261204_101815_drop_banner_targeting.up,
    down: migration_20261204_101815_drop_banner_targeting.down,
    name: '20261204_101815_drop_banner_targeting',
  },
  {
    up: migration_20261206_152824_localization.up,
    down: migration_20261206_152824_localization.down,
    name: '20261206_152824_localization',
  },
  {
    up: migration_20261207_074142_phase3_lead_locales.up,
    down: migration_20261207_074142_phase3_lead_locales.down,
    name: '20261207_074142_phase3_lead_locales',
  },
  {
    up: migration_20261207_082223_phase3_optin_consent_skipped_emails.up,
    down: migration_20261207_082223_phase3_optin_consent_skipped_emails.down,
    name: '20261207_082223_phase3_optin_consent_skipped_emails',
  },
  {
    up: migration_20261208_045255_home_banners.up,
    down: migration_20261208_045255_home_banners.down,
    name: '20261208_045255_home_banners',
  },
  {
    up: migration_20261208_065354_homepage_banner_in_home_settings.up,
    down: migration_20261208_065354_homepage_banner_in_home_settings.down,
    name: '20261208_065354_homepage_banner_in_home_settings',
  },
  {
    up: migration_20261208_075545_homepage_banner_localization.up,
    down: migration_20261208_075545_homepage_banner_localization.down,
    name: '20261208_075545_homepage_banner_localization',
  },
  {
    up: migration_20261209_081058_event_import_schema.up,
    down: migration_20261209_081058_event_import_schema.down,
    name: '20261209_081058_event_import_schema',
  },
  {
    up: migration_20261209_090320_segment_show_on_homepage.up,
    down: migration_20261209_090320_segment_show_on_homepage.down,
    name: '20261209_090320_segment_show_on_homepage',
  },
  {
    up: migration_20261209_101500_import_schema_localization.up,
    down: migration_20261209_101500_import_schema_localization.down,
    name: '20261209_101500_import_schema_localization',
  },
  {
    up: migration_20261210_051354_site_settings_show_undated_events.up,
    down: migration_20261210_051354_site_settings_show_undated_events.down,
    name: '20261210_051354_site_settings_show_undated_events',
  },
  {
    up: migration_20261211_041918_navigation_footer.up,
    down: migration_20261211_041918_navigation_footer.down,
    name: '20261211_041918_navigation_footer',
  },
  {
    up: migration_20261211_045335_run_event_block.up,
    down: migration_20261211_045335_run_event_block.down,
    name: '20261211_045335_run_event_block',
  },
  {
    up: migration_20261211_052637_run_event_actions.up,
    down: migration_20261211_052637_run_event_actions.down,
    name: '20261211_052637_run_event_actions',
  },
  {
    up: migration_20261214_051326_form_pages.up,
    down: migration_20261214_051326_form_pages.down,
    name: '20261214_051326_form_pages',
  },
  {
    up: migration_20261214_053838_hubspot_forms.up,
    down: migration_20261214_053838_hubspot_forms.down,
    name: '20261214_053838_hubspot_forms',
  },
  {
    up: migration_20261214_063451_event_guide.up,
    down: migration_20261214_063451_event_guide.down,
    name: '20261214_063451_event_guide',
  },
  {
    up: migration_20261214_084550_footer_text_to_navigation.up,
    down: migration_20261214_084550_footer_text_to_navigation.down,
    name: '20261214_084550_footer_text_to_navigation',
  },
  {
    up: migration_20261215_103619_text_ad_logo.up,
    down: migration_20261215_103619_text_ad_logo.down,
    name: '20261215_103619_text_ad_logo',
  },
  {
    up: migration_20261215_104457_text_ad_logo_size.up,
    down: migration_20261215_104457_text_ad_logo_size.down,
    name: '20261215_104457_text_ad_logo_size',
  },
  {
    up: migration_20261215_105515_text_ad_logo_image_size.up,
    down: migration_20261215_105515_text_ad_logo_image_size.down,
    name: '20261215_105515_text_ad_logo_image_size',
  },
  {
    up: migration_20261216_072248_site_pages.up,
    down: migration_20261216_072248_site_pages.down,
    name: '20261216_072248_site_pages',
  },
  {
    up: migration_20261216_073600_drop_site_pages.up,
    down: migration_20261216_073600_drop_site_pages.down,
    name: '20261216_073600_drop_site_pages',
  },
]
