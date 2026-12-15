interface InvoiceNotesFooterProps {
  notes: string;
  showAuthorizedSignatory?: boolean;
  authorizedSignatoryName?: string;
  companyName?: string;
}

export function InvoiceNotesFooter({
  notes,
  showAuthorizedSignatory = false,
  authorizedSignatoryName = 'Authorised Signatory',
  companyName,
}: InvoiceNotesFooterProps) {
  const trimmedNotes = notes?.trim();
  const signatoryLabel = authorizedSignatoryName?.trim() || 'Authorised Signatory';

  if (!trimmedNotes && !showAuthorizedSignatory) {
    return null;
  }

  return (
    <div
      data-invoice-notes="true"
      style={{
        position: 'relative',
        zIndex: 1,
        marginTop: '36px',
        paddingTop: '18px',
        borderTop: '1.5px solid #D1D5DB',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        gap: '32px',
        color: '#111827',
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
      }}>
      <div style={{ flex: 1, minWidth: 0, wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
        {trimmedNotes && (
          <>
            <p style={{ margin: 0, fontWeight: 700, color: '#111827' }}>Notes</p>
            <p
              style={{
                margin: '6px 0 0 0',
                color: '#374151',
                whiteSpace: 'pre-line',
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
                fontSize: '13px',
                lineHeight: '1.5',
              }}>
              {trimmedNotes}
            </p>
          </>
        )}
      </div>

      {showAuthorizedSignatory && (
        <div
          data-invoice-signatory="true"
          style={{
            width: '220px',
            flexShrink: 0,
            textAlign: 'center',
            marginLeft: 'auto',
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
          }}>
          {companyName && (
            <p
              style={{
                margin: '0 0 40px 0',
                fontSize: '12px',
                fontWeight: 600,
                color: '#374151',
              }}>
              For {companyName}
            </p>
          )}
          <div
            style={{
              marginTop: companyName ? 0 : '48px',
              paddingTop: '6px',
              borderTop: '1.5px solid #111827',
              fontSize: '13px',
              fontWeight: 700,
              color: '#111827',
            }}>
            {signatoryLabel}
          </div>
        </div>
      )}
    </div>
  );
}
