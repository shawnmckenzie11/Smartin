import { useCallback } from "react";

/* global Office */

export interface ExtractedEmail {
  subject: string;
  sender: { name: string; address: string };
  recipients: string[];
  cc: string[];
  body_html: string;
  body_text: string;
  received_at: string;
  attachment_names: string[];
  message_id: string;
}

export function useEmailExtract() {
  const extract = useCallback((): Promise<ExtractedEmail> => {
    return new Promise((resolve, reject) => {
      const item = Office.context.mailbox.item;
      if (!item) return reject(new Error("No email selected"));

      // Get body — plain text preferred for token efficiency
      item.body.getAsync(Office.CoercionType.Text, (bodyResult) => {
        if (bodyResult.status === Office.AsyncResultStatus.Failed) {
          return reject(new Error("Could not read email body"));
        }

        item.body.getAsync(Office.CoercionType.Html, (htmlResult) => {
          // In some environments, item.to or item.from might be undefined, handle gracefully
          const toRecipients = (item as any).to || [];
          const ccRecipients = (item as any).cc || [];
          const attachmentsList = item.attachments || [];

          const recipients = toRecipients.map((r: any) => r.emailAddress) ?? [];
          const cc = ccRecipients.map((r: any) => r.emailAddress) ?? [];
          const attachments = attachmentsList.map((a: any) => a.name) ?? [];

          resolve({
            subject: item.subject ?? "",
            sender: {
              name: item.from?.displayName ?? "",
              address: item.from?.emailAddress ?? "",
            },
            recipients,
            cc,
            body_html: htmlResult.value ?? "",
            body_text: bodyResult.value ?? "",
            received_at: item.dateTimeCreated?.toISOString() ?? "",
            attachment_names: attachments,
            message_id: (item as any).internetMessageId ?? "",
          });
        });
      });
    });
  }, []);

  return { extract };
}
