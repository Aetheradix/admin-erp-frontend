interface InvoiceNotesFooterProps {
  notes: string;
}

export function InvoiceNotesFooter({ notes }: InvoiceNotesFooterProps) {
  const trimmedNotes = notes?.trim();

  return (
    <>
      {trimmedNotes && (
        <div
          data-invoice-notes="true"
          style={{
            position: 'relative',
            zIndex: 1,
            marginTop: '36px',
            paddingTop: '16px',
            borderTop: '1.5px solid #D1D5DB',
            color: '#111827',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
          }}>
          <p style={{ margin: 0, fontWeight: 700, color: '#111827' }}>Notes</p>

          <p
            style={{
              margin: '6px 0 0 0',
              color: '#374151',
              whiteSpace: 'pre-line',
            }}>
            {trimmedNotes}
          </p>
        </div>
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          marginTop: '36px',
          paddingTop: '16px',
          borderTop: '1.5px solid #D1D5DB',
          textAlign: 'center',
          color: '#6B7280',
          fontSize: '13px',
        }}>
        Thank you for your business!
      </div>
    </>
  );
}
