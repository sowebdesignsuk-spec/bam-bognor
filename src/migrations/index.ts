import * as migration_20260924_122119_initial from './20260924_122119_initial';
import * as migration_20260924_163921_media_storage_object_key from './20260924_163921_media_storage_object_key';
import * as migration_20260925_074816_membership_tiers from './20260925_074816_membership_tiers';
import * as migration_20260925_080201_pages_homepage from './20260925_080201_pages_homepage';
import * as migration_20260925_080423_page_name from './20260925_080423_page_name';
import * as migration_20260925_090318_forms_orgs_profiles from './20260925_090318_forms_orgs_profiles';
import * as migration_20260925_105544_donations from './20260925_105544_donations';
import * as migration_20260925_133227_listings_claims from './20260925_133227_listings_claims';
import * as migration_20260925_141334_venue_staff_notes from './20260925_141334_venue_staff_notes';
import * as migration_20260925_145822_media_credit_links from './20260925_145822_media_credit_links';
import * as migration_20261013_225902_event_facebook_url from './20261013_225902_event_facebook_url';
import * as migration_20261014_095651_venue_membership from './20261014_095651_venue_membership';

export const migrations = [
  {
    up: migration_20260924_122119_initial.up,
    down: migration_20260924_122119_initial.down,
    name: '20260924_122119_initial',
  },
  {
    up: migration_20260924_163921_media_storage_object_key.up,
    down: migration_20260924_163921_media_storage_object_key.down,
    name: '20260924_163921_media_storage_object_key',
  },
  {
    up: migration_20260925_074816_membership_tiers.up,
    down: migration_20260925_074816_membership_tiers.down,
    name: '20260925_074816_membership_tiers',
  },
  {
    up: migration_20260925_080201_pages_homepage.up,
    down: migration_20260925_080201_pages_homepage.down,
    name: '20260925_080201_pages_homepage',
  },
  {
    up: migration_20260925_080423_page_name.up,
    down: migration_20260925_080423_page_name.down,
    name: '20260925_080423_page_name',
  },
  {
    up: migration_20260925_090318_forms_orgs_profiles.up,
    down: migration_20260925_090318_forms_orgs_profiles.down,
    name: '20260925_090318_forms_orgs_profiles',
  },
  {
    up: migration_20260925_105544_donations.up,
    down: migration_20260925_105544_donations.down,
    name: '20260925_105544_donations',
  },
  {
    up: migration_20260925_133227_listings_claims.up,
    down: migration_20260925_133227_listings_claims.down,
    name: '20260925_133227_listings_claims',
  },
  {
    up: migration_20260925_141334_venue_staff_notes.up,
    down: migration_20260925_141334_venue_staff_notes.down,
    name: '20260925_141334_venue_staff_notes',
  },
  {
    up: migration_20260925_145822_media_credit_links.up,
    down: migration_20260925_145822_media_credit_links.down,
    name: '20260925_145822_media_credit_links',
  },
  {
    up: migration_20261013_225902_event_facebook_url.up,
    down: migration_20261013_225902_event_facebook_url.down,
    name: '20261013_225902_event_facebook_url',
  },
  {
    up: migration_20261014_095651_venue_membership.up,
    down: migration_20261014_095651_venue_membership.down,
    name: '20261014_095651_venue_membership'
  },
];
