/** 关联方联系人 */
export interface TradeContact {
  id?: number;
  name?: string;
  position?: string;
  phone?: string;
  email?: string;
  wechat?: string;
  isDefault?: number;
  remark?: string;
  sort?: number;
}

/** 关联方银行账户 */
export interface TradeBankAccount {
  id?: number;
  bankName?: string;
  bankNo?: string;
  bankAccount?: string;
  accountName?: string;
  currency?: string;
  isDefault?: number;
  remark?: string;
  sort?: number;
}
