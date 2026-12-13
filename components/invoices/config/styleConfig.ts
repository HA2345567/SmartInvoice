import { InvoiceStyle } from '../types';

export interface StyleDefinition {
    id: InvoiceStyle;
    name: string;
    description: string;
    preview: string;
    category: 'tech' | 'finance' | 'ecommerce' | 'productivity' | 'creative' | 'pastel';
    tags: string[];
}

export const DESIGN_STYLES: StyleDefinition[] = [
    // Premium Tech Company Styles
    {
        id: 'stripe',
        name: 'Stripe Style',
        description: 'Premium SaaS billing with gradient headers, rounded cards, and clean data tables.',
        preview: '/previews/stripe.png',
        category: 'tech',
        tags: ['SaaS', 'Modern', 'Premium']
    },
    {
        id: 'google',
        name: 'Google Cloud',
        description: 'Material Design inspired with color-coded headers and structured data layout.',
        preview: '/previews/google.png',
        category: 'tech',
        tags: ['Cloud', 'Material', 'Clean']
    },
    {
        id: 'salesforce',
        name: 'Salesforce',
        description: 'Enterprise CRM billing with account cards, opportunity linking, and activity feed.',
        preview: '/previews/salesforce.png',
        category: 'tech',
        tags: ['CRM', 'Enterprise', 'Professional']
    },
    {
        id: 'shopify',
        name: 'Shopify',
        description: 'E-commerce platform style with order tracking, product cards, and store branding.',
        preview: '/previews/shopify.png',
        category: 'ecommerce',
        tags: ['E-commerce', 'Store', 'Merchant']
    },
    {
        id: 'slack',
        name: 'Slack',
        description: 'Workspace billing with channel listings, member counts, and payment actions.',
        preview: '/previews/slack.png',
        category: 'productivity',
        tags: ['Team', 'Subscription', 'Workspace']
    },
    {
        id: 'notion',
        name: 'Notion',
        description: 'Document-style invoices with cover images, properties, and database views.',
        preview: '/previews/notion.png',
        category: 'productivity',
        tags: ['Minimal', 'Documentation', 'Block-based']
    },
    // Original Premium Styles
    {
        id: 'ultra-luxury',
        name: 'Apple Style',
        description: 'Ultra-clean, minimal design with broad whitespace and elegant typography.',
        preview: '/previews/ultra-luxury.png',
        category: 'tech',
        tags: ['Minimal', 'Premium', 'Luxury']
    },
    {
        id: 'financial',
        name: 'Goldman Sachs',
        description: 'Formal, traditional serif typography for financial and legal documents.',
        preview: '/previews/financial.png',
        category: 'finance',
        tags: ['Banking', 'Formal', 'Corporate']
    },
    {
        id: 'microsoft',
        name: 'Microsoft 365',
        description: 'Structured, organized design with blue accent color and clear sections.',
        preview: '/previews/microsoft.png',
        category: 'tech',
        tags: ['Enterprise', 'Modern', 'Office']
    },
    {
        id: 'amazon',
        name: 'Amazon Business',
        description: 'Efficient, dense, data-focused layout optimized for quick scanning.',
        preview: '/previews/amazon.png',
        category: 'ecommerce',
        tags: ['Marketplace', 'Efficient', 'Data-heavy']
    },
    {
        id: 'creative-agency',
        name: 'Creative Agency',
        description: 'Bold, vibrant design with modern typography and visual impact.',
        preview: '/previews/creative-agency.png',
        category: 'creative',
        tags: ['Design', 'Bold', 'Modern']
    },
    {
        id: 'professional-services',
        name: 'McKinsey Style',
        description: 'Elegant, high-end consulting layout with executive summary format.',
        preview: '/previews/professional-services.png',
        category: 'finance',
        tags: ['Consulting', 'Executive', 'Premium']
    },
    {
        id: 'figma',
        name: 'Figma',
        description: 'Design-forward canvas with vibrant violet accents and clean structural blocks.',
        preview: '/previews/figma.png',
        category: 'creative',
        tags: ['Design', 'Canvas', 'Modern']
    },
    {
        id: 'linear',
        name: 'Linear',
        description: 'Precision engineering aesthetic with indigo hairlines and crisp typography.',
        preview: '/previews/linear.png',
        category: 'productivity',
        tags: ['Engineering', 'Minimal', 'SaaS']
    },
    {
        id: 'vercel',
        name: 'Vercel',
        description: 'High-contrast monochrome Swiss grid built for modern developer platforms.',
        preview: '/previews/vercel.png',
        category: 'tech',
        tags: ['Monochrome', 'Developer', 'Swiss']
    },
    {
        id: 'editorial-dark',
        name: 'Noir Obsidian',
        description: 'Dark editorial invoice with an abstract wave cover banner, bold display header, and crisp 3-column metadata.',
        preview: '/previews/editorial-dark.png',
        category: 'pastel',
        tags: ['Dark', 'Editorial', 'Studio']
    },
    {
        id: 'pastel-lavender',
        name: 'Muted Lavender',
        description: 'Soft periwinkle pastel frame with rounded cover art, airy spacing, and modern editorial typography.',
        preview: '/previews/pastel-lavender.png',
        category: 'pastel',
        tags: ['Pastel', 'Lavender', 'Editorial']
    },
    {
        id: 'pastel-sage',
        name: 'Muted Sage',
        description: 'Calm botanical sage pastel backdrop with clean hairline tables and refined neutral contrast.',
        preview: '/previews/pastel-sage.png',
        category: 'pastel',
        tags: ['Pastel', 'Sage', 'Calm']
    },
    {
        id: 'pastel-sand',
        name: 'Warm Sand',
        description: 'Warm oat and sand pastel canvas designed for studios, consultants, and creative retainers.',
        preview: '/previews/pastel-sand.png',
        category: 'pastel',
        tags: ['Pastel', 'Warm', 'Studio']
    },
    {
        id: 'pastel-rose',
        name: 'Dusty Rose',
        description: 'Soft dusty rose pastel frame with balanced whitespace and understated luxury.',
        preview: '/previews/pastel-rose.png',
        category: 'pastel',
        tags: ['Pastel', 'Rose', 'Minimal']
    },
    {
        id: 'pastel-slate',
        name: 'Nordic Mist',
        description: 'Cool slate-mist pastel canvas with crisp geometric alignment and modern typography.',
        preview: '/previews/pastel-slate.png',
        category: 'pastel',
        tags: ['Pastel', 'Mist', 'Clean']
    },
    // New Iconic Enterprise & Modern Archetype Styles
    {
        id: 'apple',
        name: 'Apple Services',
        description: 'Cupertino-grade minimalist hardware & services invoice with SF typographic hierarchy and hairline precision.',
        preview: '/previews/apple.png',
        category: 'tech',
        tags: ['Apple', 'Minimal', 'Hardware']
    },
    {
        id: 'aws',
        name: 'Amazon Web Services',
        description: 'Cloud infrastructure billing statement with account/region metadata, dense usage rows, and AWS amber accents.',
        preview: '/previews/aws.png',
        category: 'tech',
        tags: ['AWS', 'Cloud', 'Enterprise']
    },
    {
        id: 'oracle',
        name: 'Oracle Enterprise',
        description: 'Structured ERP & license-schedule invoice with Redwood crimson rules and formal remittance grids.',
        preview: '/previews/oracle.png',
        category: 'finance',
        tags: ['Oracle', 'ERP', 'Enterprise']
    },
    {
        id: 'ibm',
        name: 'IBM Carbon',
        description: 'Carbon Design System technical grid with crisp 2px blue rules and high-density tabular clarity.',
        preview: '/previews/ibm.png',
        category: 'tech',
        tags: ['IBM', 'Technical', 'Grid']
    },
    {
        id: 'adobe',
        name: 'Adobe Creative Cloud',
        description: 'Bold crimson editorial header with clean seat-licensing summary and modern studio polish.',
        preview: '/previews/adobe.png',
        category: 'creative',
        tags: ['Adobe', 'Creative', 'Licensing']
    },
    {
        id: 'swiss-editorial',
        name: 'Swiss Editorial',
        description: 'International Typographic Style with asymmetric grid proportions and vermilion accent rules.',
        preview: '/previews/swiss-editorial.png',
        category: 'creative',
        tags: ['Swiss', 'Editorial', 'Grid']
    },
    {
        id: 'brutalist-mono',
        name: 'Brutalist Mono',
        description: 'High-contrast 2px black framing, zero border-radius, and monospace tabular precision.',
        preview: '/previews/brutalist-mono.png',
        category: 'creative',
        tags: ['Brutalist', 'Monospace', 'Bold']
    },
    {
        id: 'bento-grid',
        name: 'Bento Grid',
        description: 'Modular rounded bento cards with scannable KPI summary tiles and crisp modern spacing.',
        preview: '/previews/bento-grid.png',
        category: 'productivity',
        tags: ['Bento', 'Modern', 'Cards']
    },
    {
        id: 'glass-dark',
        name: 'Obsidian Glass',
        description: 'Sleek dark-mode glassmorphic canvas with luminous cyan-violet accents and high-contrast legibility.',
        preview: '/previews/glass-dark.png',
        category: 'tech',
        tags: ['Dark', 'Glass', 'Modern']
    },
    {
        id: 'nordic-minimal',
        name: 'Nordic Minimal',
        description: 'Warm stone paper surface with muted forest-green accents and calm Scandinavian whitespace.',
        preview: '/previews/nordic-minimal.png',
        category: 'pastel',
        tags: ['Nordic', 'Minimal', 'Warm']
    }
];
