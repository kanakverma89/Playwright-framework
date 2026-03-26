/**
 * API endpoint constants for AutomationExercise.com
 */

export const Endpoints = {
  // Auth
  LOGIN: '/verifyLogin',
  REGISTER: '/createAccount',
  DELETE_ACCOUNT: '/deleteAccount',

  // Products
  PRODUCTS_LIST: '/productsList',
  BRANDS_LIST: '/brandsList',
  SEARCH_PRODUCT: '/searchProduct',

  // User
  GET_USER_DETAIL: '/getUserDetailByEmail',
} as const;
