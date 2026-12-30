import { notifyUser } from "./notification.service.js";
import { maskAccountNumber } from "./receiver.service.js";
import { Account } from '../models/account.model.js';
import { transactionTemplate } from '../templates/loginAlert.template.js';
import { sendEmail } from './email.service.js';

async function notify(transaction, accountId, type) {
    const { user, currency, accountNumber } = await Account.findById(accountId).populate('user', 'name email');
    const date = transaction.updatedAt;
    const timeZone = 'Asia/Kolkata';
    const rows = [
        ['Amount', transaction.amount.toLocaleString('en-IN', { style: 'currency', currency })],
        ['Currency', currency],
        ['Account', maskAccountNumber(accountNumber)],
        ['Reference', String(transaction._id)],
        ['Date', date.toLocaleDateString('en-IN', { timeZone, dateStyle: 'medium' })],
        ['Time', date.toLocaleTimeString('en-IN', { timeZone }) + ' IST']
    ];
    if (transaction.toVaultoraId) {
        rows.push(["Destination", transaction.toVaultoraId]);
    }

    const text = ['Hello ' + user.name, type, ...rows.map(row => row.join(': ')),
        'Status: ' + transaction.status].join('\n');
    notifyUser(user._id, type === "Debit" ? "TRANSACTION_DEBIT" : "TRANSACTION_CREDIT", {
        account: accountId,
        transaction: transaction._id,
        sendEmail: () => sendEmail(user.email, 'Vaultora | ' + type + ' notification', text,
            transactionTemplate(user.name, rows, type))
    });
}

export function notifyTransfer(transaction, initialFunding = false) {
    if (transaction.status !== 'COMPLETED') return;
    setImmediate(() => {
        const failed = () => console.error('Transaction notification failed');
        if (!initialFunding) notify(transaction, transaction.fromAccount, 'Debit').catch(failed);
        notify(transaction, transaction.toAccount, 'Credit').catch(failed);
    });
}
