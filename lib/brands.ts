export type BrandId = 'kasper-fx' | 'pro-stock-fund';
export type Brand = { id: BrandId; name: string; descriptor: string; accent: string; topics: string[]; guardrails: string[] };
export const BRANDS: Record<BrandId, Brand> = {
  'kasper-fx': {
    id: 'kasper-fx', name: 'KASPER FX', descriptor: 'Forex • Gold • Trading education', accent: '#24C79A',
    topics: ['XAUUSD and gold-market education', 'Forex fundamentals', 'Risk management and trading psychology', 'Market structure and technical analysis'],
    guardrails: ['Never promise profits or guaranteed returns.', 'Do not present a setup as a certainty or personalized financial advice.', 'Clearly label hypothetical examples and educational content.', 'Do not invent live prices, performance, client results, or regulatory status.']
  },
  'pro-stock-fund': {
    id: 'pro-stock-fund', name: 'PRO STOCK FUND', descriptor: 'Indian equities • Investing • Financial education', accent: '#D6B56D',
    topics: ['Indian stock-market education', 'Long-term investing concepts', 'Financial product explainers', 'Market literacy and risk awareness'],
    guardrails: ['Never promise returns or guaranteed profits.', 'Do not invent SEBI registration, exchange membership, product terms, fees, or performance.', 'Distinguish education from investment advice.', 'Use only verified facts for financial products and market data.']
  }
};
