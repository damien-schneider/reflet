export function getEmailCardStyles(primaryColor: string): string {
  return `
    .reflet-email-card {
      align-self: stretch;
      margin: 0;
      padding: 12px;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      background: #f9fafb;
    }

    .reflet-email-note {
      font-size: 13px;
      color: #4b5563;
    }

    .reflet-email-label {
      display: block;
      margin-bottom: 8px;
      font-size: 13px;
      font-weight: 600;
    }

    .reflet-email-row {
      display: flex;
      gap: 8px;
    }

    .reflet-email-input {
      flex: 1;
      min-width: 0;
      padding: 8px 12px;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      font-size: 16px;
      font-family: inherit;
      outline: none;
    }

    .reflet-email-input:focus {
      border-color: ${primaryColor};
    }

    .reflet-email-btn {
      padding: 8px 12px;
      border: none;
      border-radius: 8px;
      background: ${primaryColor};
      color: var(--reflet-on-primary);
      font-size: 13px;
      font-family: inherit;
      cursor: pointer;
    }

    .reflet-email-btn:disabled {
      cursor: default;
      opacity: 0.6;
    }

    .reflet-email-card .reflet-send-error {
      padding: 8px 0 0;
    }
  `;
}
