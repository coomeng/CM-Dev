<script lang="ts" setup>
import type { TradeBankAccount, TradeContact } from '#/api/cmge/trade/types';
import type { TradeSupplierApi } from '#/api/cmge/trade/supplier';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createSupplier,
  getSupplier,
  updateSupplier,
} from '#/api/cmge/trade/supplier';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ContactForm from '../../components/ContactForm.vue';
import BankAccountForm from '../../components/BankAccountForm.vue';

const emit = defineEmits(['success']);
const formData = ref<TradeSupplierApi.Supplier>();
const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['供应商'])
    : $t('ui.actionTitle.create', ['供应商']);
});

const contacts = ref<TradeContact[]>([]);
const bankAccounts = ref<TradeBankAccount[]>([]);
const contactFormRef = ref<InstanceType<typeof ContactForm>>();
const bankAccountFormRef = ref<InstanceType<typeof BankAccountForm>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    if (!contactFormRef.value?.validate()) return;
    if (!bankAccountFormRef.value?.validate()) return;
    modalApi.lock();
    const data = (await formApi.getValues()) as TradeSupplierApi.Supplier;
    data.contacts = contacts.value;
    data.bankAccounts = bankAccounts.value;
    try {
      await (formData.value?.id ? updateSupplier(data) : createSupplier(data));
      await modalApi.close();
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      contacts.value = [];
      bankAccounts.value = [];
      return;
    }
    const data = modalApi.getData<TradeSupplierApi.Supplier>();
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getSupplier(data.id);
      await formApi.setValues(formData.value);
      contacts.value = formData.value.contacts ?? [];
      bankAccounts.value = formData.value.bankAccounts ?? [];
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-[900px]" :title="getTitle">
    <div class="max-h-[70vh] overflow-y-auto">
    <Form class="mx-4" />
    <div class="mx-4 mt-4 space-y-4">
      <ContactForm
        ref="contactFormRef"
        :contacts="contacts"
        @update:contacts="(val) => (contacts = val)"
      />
      <BankAccountForm
        ref="bankAccountFormRef"
        :bank-accounts="bankAccounts"
        @update:bank-accounts="(val) => (bankAccounts = val)"
      />
    </div>
    </div>
  </Modal>
</template>
