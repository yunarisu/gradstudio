import { FormError } from '../../../shared/Feedback.jsx';
import {
  formatStudioClock,
  formatStudioDate,
  formatStudioDateTime,
} from '../../../shared/format.js';
import { StatusBadge } from './StatusBadge.jsx';
import { proposalStatuses } from './conversations.js';

function ExtraNames({ ids, service }) {
  if (!ids.length) return 'Không chọn dịch vụ bổ sung';
  return ids.map((id) => service?.extras.find((extra) => extra.id === id)?.name ?? id).join(', ');
}

export function BookingRequestCard({ bookingRequest, services }) {
  const service = services.find(({ id }) => id === bookingRequest.serviceId);

  return (
    <section className="panel stack" aria-labelledby="booking-request-title">
      <h2 id="booking-request-title">Yêu cầu đặt lịch</h2>
      <dl className="conversation-terms">
        <div>
          <dt>Loại chụp</dt>
          <dd>{service?.name ?? bookingRequest.serviceId}</dd>
        </div>
        <div>
          <dt>Ngày giờ mong muốn</dt>
          <dd>
            <time dateTime={bookingRequest.preferredStartAt}>
              {formatStudioDateTime(bookingRequest.preferredStartAt)}
            </time>
          </dd>
        </div>
        <div>
          <dt>Dịch vụ bổ sung</dt>
          <dd>
            <ExtraNames ids={bookingRequest.extraIds} service={service} />
          </dd>
        </div>
      </dl>
    </section>
  );
}

const segmentLabels = { MAKEUP: 'Trang điểm', SHOOT: 'Chụp ảnh' };

function ProposalSchedule({ segments }) {
  if (!segments.length) return <p className="muted">Chưa có mốc thời gian trong đề xuất.</p>;

  return (
    <ol className="proposal-schedule">
      {segments.map(({ kind, startAt, endAt }) => {
        const sameDay = formatStudioDate(startAt) === formatStudioDate(endAt);
        return (
          <li key={kind}>
            <strong>{segmentLabels[kind] ?? kind}</strong>
            <p>
              <time dateTime={startAt}>
                {sameDay ? formatStudioClock(startAt) : formatStudioDateTime(startAt)}
              </time>
              {' – '}
              <time dateTime={endAt}>
                {sameDay ? formatStudioClock(endAt) : formatStudioDateTime(endAt)}
              </time>
            </p>
            {sameDay && <p className="muted">{formatStudioDate(startAt)}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function ProposalCard({ proposal, bookingId, services, pending, error, onDecision }) {
  const service = services.find((item) =>
    item.packages.some(({ id }) => id === proposal.packageId),
  );
  const packageInfo = service?.packages.find(({ id }) => id === proposal.packageId);
  const awaitingDecision = proposal.status === 'PENDING';
  const accepted = proposal.status === 'ACCEPTED';

  return (
    <section id="de-xuat" className="panel stack" aria-labelledby="proposal-title">
      <div className="panel-heading">
        <h2 id="proposal-title">Đề xuất của studio</h2>
        <StatusBadge status={proposal.status} labels={proposalStatuses} announce />
      </div>
      <dl className="conversation-terms">
        <div>
          <dt>Gói chụp</dt>
          <dd>{packageInfo?.name ?? proposal.packageId}</dd>
        </div>
        {proposal.extraIds.length > 0 && (
          <div>
            <dt>Dịch vụ bổ sung</dt>
            <dd>
              <ExtraNames ids={proposal.extraIds} service={service} />
            </dd>
          </div>
        )}
      </dl>
      <ProposalSchedule segments={proposal.segments} />
      {(awaitingDecision || accepted) && (
        <p className="notice">
          {awaitingDecision
            ? 'Chọn Đồng ý để xác nhận bạn chấp thuận đề xuất. '
            : !bookingId && 'Bạn đã đồng ý. Studio sẽ tạo lịch hẹn để bạn đặt cọc. '}
          Lịch được giữ sau khi đặt cọc thành công và studio kiểm tra lại tài nguyên.
        </p>
      )}
      {proposal.status === 'DECLINED' && (
        <p className="muted">Bạn có thể nhắn cho studio để trao đổi thời gian khác.</p>
      )}
      {awaitingDecision && (
        <>
          <FormError>{error}</FormError>
          <div className="actions">
            <button
              className="button"
              type="button"
              onClick={() => onDecision('ACCEPT')}
              disabled={Boolean(pending)}
            >
              {pending === 'ACCEPT' ? 'Đang gửi…' : 'Đồng ý'}
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => onDecision('DECLINE')}
              disabled={Boolean(pending)}
            >
              {pending === 'DECLINE' ? 'Đang gửi…' : 'Từ chối'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
