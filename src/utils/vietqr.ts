import { USD_TO_VND_RATE } from './format';
import { storage } from './storage';
import { removeVietnameseTones } from './vietnamese';

export interface VietQrAccountInfo {
  bankName: string;
  bankCode: string;
  accountNo: string;
  accountName: string;
}

export const BANK_CODES: Record<string, string> = {
  Vietcombank: 'VCB',
  Techcombank: 'TCB',
  'MB Bank': 'MB',
  ACB: 'ACB',
  VPBank: 'VPB',
  BIDV: 'BIDV',
  TPBank: 'TPB',
  VietinBank: 'ICB',
  Sacombank: 'STB',
};

export const VIETQR_BANK_OPTIONS = Object.keys(BANK_CODES);

const DEFAULT_AIRBNB_ACCOUNT: VietQrAccountInfo = {
  bankName: 'Vietcombank',
  bankCode: 'VCB',
  accountNo: '1029384756',
  accountName: 'AIRBNB CYBERSOFT',
};

/** Normalizes bank account input by stripping whitespace. */
export const sanitizeBankAccountInput = (raw: string): string => raw.replace(/\s+/g, '');

/** Checks whether a bank account number has a valid 6-20 digit format for VietQR. */
export const isValidBankAccount = (accountNo: string): boolean =>
  /^\d{6,20}$/.test(sanitizeBankAccountInput(accountNo));

/** Resolves VietQR short bank code for a display bank name. */
export const getVietQrBankCode = (bankName: string): string => BANK_CODES[bankName] || 'VCB';

/** Resolves display bank name from a VietQR short bank code. */
export const getBankNameByCode = (bankCode?: string): string => {
  if (!bankCode) return 'Vietcombank';
  const normalized = bankCode.trim().toUpperCase();
  const matched = Object.entries(BANK_CODES).find(([, code]) => code === normalized);
  return matched ? matched[0] : 'Vietcombank';
};

/** Builds standardized VietQR account info from Host bank details. */
export const createHostVietQrAccount = (params: {
  bankName: string;
  accountNo: string;
  accountName?: string;
}): VietQrAccountInfo => {
  const bankName = params.bankName || 'Vietcombank';
  const cleanedName = params.accountName
    ? removeVietnameseTones(params.accountName).toUpperCase()
    : '';
  return {
    bankName,
    bankCode: getVietQrBankCode(bankName),
    accountNo: sanitizeBankAccountInput(params.accountNo),
    accountName: cleanedName || 'CHU NHA AIRBNB',
  };
};

/** Resolves the receiving bank account (Host's bank if owned by an approved Host, else platform default). */
export const resolveReceivingBankAccount = (roomId?: number): VietQrAccountInfo => {
  if (!roomId) return DEFAULT_AIRBNB_ACCOUNT;

  const owner = storage.getRoomOwner(roomId);
  if (owner.ownerId) {
    const hostProfile = storage.getHostProfile(owner.ownerId);
    if (hostProfile?.bankAccount?.trim()) {
      return createHostVietQrAccount({
        bankName: hostProfile.bankName,
        accountNo: hostProfile.bankAccount,
        accountName: hostProfile.fullName,
      });
    }
  }

  return DEFAULT_AIRBNB_ACCOUNT;
};

/** Builds a real scannable VietQR SVG image URL using the official img.vietqr.io compact2 template. */
export const buildVietQrImageUrl = (params: {
  account: VietQrAccountInfo;
  amountUsd?: number;
  addInfo?: string;
}): string => {
  const query = new URLSearchParams({
    accountName: params.account.accountName,
  });
  if (typeof params.amountUsd === 'number' && params.amountUsd > 0) {
    const amountVnd = Math.max(1000, Math.round(params.amountUsd * USD_TO_VND_RATE));
    query.set('amount', String(amountVnd));
  }
  if (params.addInfo?.trim()) {
    query.set('addInfo', params.addInfo.trim());
  }
  return `https://img.vietqr.io/image/${params.account.bankCode}-${encodeURIComponent(
    params.account.accountNo,
  )}-compact2.svg?${query.toString()}`;
};
