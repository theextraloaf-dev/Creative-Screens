/* The starting content: what the site had when the admin was made (content/*.json). */
import clients from '../../content/clients.json' with { type: 'json' };
import faq from '../../content/faq.json' with { type: 'json' };
import home from '../../content/home.json' with { type: 'json' };
import services from '../../content/services.json' with { type: 'json' };
import settings from '../../content/settings.json' with { type: 'json' };
import work from '../../content/work.json' with { type: 'json' };
import type { Content } from '../../content/schema.ts';

export const seed = { services, work, clients, faq, home, settings } as Content;
