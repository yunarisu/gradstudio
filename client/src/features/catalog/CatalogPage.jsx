import { Link } from 'react-router-dom';
import { paths } from '../../app/paths.js';
import { LoadError, Loading } from '../../shared/Feedback.jsx';
import { formatVnd } from '../../shared/format.js';
import { useSession } from '../../shared/session/SessionProvider.jsx';
import { useCatalog } from './catalog.js';
import './catalog.css';

function ServiceCard({ service }) {
  return (
    <article className="panel catalog-service">
      {service.sampleImages.map(({ url, alt }) => (
        <img key={url} src={url} alt={alt} loading="lazy" />
      ))}
      <div className="catalog-service-intro">
        <h3>{service.name}</h3>
        <p className="muted">{service.summary}</p>
      </div>
      <div className="catalog-service-section">
        <h4>Gói chụp</h4>
        {service.packages.length ? (
          <ul className="catalog-package-list">
            {service.packages.map((packageInfo) => {
              const included = service.extras.filter(({ id }) =>
                packageInfo.includedExtraIds.includes(id),
              );
              return (
                <li key={packageInfo.id}>
                  <strong>{packageInfo.name}</strong>
                  <span className="catalog-price">{formatVnd(packageInfo.price)}</span>
                  <span className="muted">
                    {packageInfo.durationMinutes} phút · {packageInfo.photoLimit} ảnh chỉnh sửa
                  </span>
                  {included.length > 0 && (
                    <span className="muted">
                      Đã gồm {included.map(({ name }) => name).join(', ')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">Chưa có gói chụp.</p>
        )}
      </div>
      <div className="catalog-service-section">
        <h4>Dịch vụ bổ sung</h4>
        {service.extras.length ? (
          <ul className="catalog-extras">
            {service.extras.map(({ id, name, price }) => (
              <li key={id}>
                <span>{name}</span>
                <strong>{formatVnd(price)}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Chưa có dịch vụ bổ sung.</p>
        )}
      </div>
    </article>
  );
}

function Reviews({ services }) {
  const reviews = services.flatMap((service) =>
    service.reviews.map((review, index) => ({
      ...review,
      serviceName: service.name,
      key: `${service.id}-${index}`,
    })),
  );

  return (
    <section className="catalog-section" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Đánh giá</h2>
      {reviews.length ? (
        <div className="catalog-grid">
          {reviews.map(({ key, name, serviceName, rating, text, fictional }) => (
            <figure className="panel catalog-review" key={key}>
              <p className="catalog-rating">{rating}/5 sao</p>
              <blockquote>{text}</blockquote>
              <figcaption className="muted">
                <strong>{name}</strong> · {serviceName}
                {fictional && <small>Đánh giá hư cấu</small>}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="muted">Chưa có đánh giá.</p>
      )}
    </section>
  );
}

export function CatalogPage() {
  const { user } = useSession();
  const { data, loading, error, retry } = useCatalog();
  const services = data?.services ?? [];
  const canConsult = !user || user.role === 'customer';

  return (
    <>
      <section className="catalog-hero" aria-labelledby="catalog-title">
        <div className="catalog-intro">
          <h1 id="catalog-title">
            Lưu lại ngày <em>ra trường</em>
          </h1>
          <p className="muted">
            Xem các gói chụp tốt nghiệp, kỷ yếu và chân dung. Chia sẻ thời gian bạn muốn chụp để
            studio tư vấn.
          </p>
          <div className="actions">
            {canConsult && (
              <Link className="button" to={paths.customerConversations}>
                Trao đổi với studio
              </Link>
            )}
            <a className="text-link" href="#dich-vu">
              Xem gói chụp <span aria-hidden="true">&nbsp;↓</span>
            </a>
          </div>
        </div>
        <img
          className="catalog-hero-image"
          src="/assets/graduation.svg"
          width="640"
          height="700"
          alt="Minh họa mũ tốt nghiệp và cuộn bằng"
        />
      </section>
      <section id="dich-vu" className="catalog-section" aria-labelledby="services-title">
        <h2 id="services-title">Dịch vụ và gói chụp</h2>
        {loading && <Loading>Đang tải danh mục dịch vụ…</Loading>}
        {error && (
          <LoadError error={error} message="Không tải được danh mục dịch vụ." onRetry={retry} />
        )}
        {data &&
          (services.length ? (
            <div className="catalog-grid">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          ) : (
            <p className="panel muted">Chưa có dịch vụ trong danh mục.</p>
          ))}
      </section>
      {services.length > 0 && <Reviews services={services} />}
    </>
  );
}
