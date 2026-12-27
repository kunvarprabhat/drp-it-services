import {
  getCachedPortfolio,
  getCachedPricing,
  getCachedServices,
} from '@/lib/api/cachedCatalog';

export async function fetchServices() {
  return getCachedServices();
}

export async function fetchPortfolio() {
  return getCachedPortfolio();
}

export async function fetchPricing() {
  return getCachedPricing();
}
