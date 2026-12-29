const areas = [
    ["work", "Công việc", "Các việc và dự án liên quan đến công việc."],
    ["learning", "Học tập", "Các ghi chú, việc và kế hoạch học tập."],
    ["health", "Sức khỏe", "Các việc và sự kiện chăm sóc sức khỏe."],
    ["finance", "Tài chính", "Các việc và ghi chú quản lý tài chính."],
    ["family", "Mối quan hệ", "Các việc và sự kiện dành cho người thân."],
    ["home", "Nhà cửa", "Các việc duy trì không gian sống."],
    ["personal", "Giải trí & trải nghiệm", "Các kế hoạch và trải nghiệm cá nhân."]
] as const;

/** Renders the shared Life Areas context without inventing specialist records. */
export default function AreasPage() {
    return (
        <div className="areas-page">
            <header className="page-header">
                <div>
                    <p className="eyebrow">Không gian chung</p>
                    <h1>7 khu vực cuộc sống</h1>
                    <p>Gom Việc, Dự án, Ghi chú và Sự kiện theo từng mảng sống.</p>
                </div>
            </header>
            <div className="area-grid">
                {areas.map(([key, label, description]) => (
                    <a className="area-card" href={`/areas#${key}`} id={key} key={key}>
                        <span className="area-image" aria-hidden="true">
                            <span className={`area-dot area-dot-${key}`} />
                        </span>
                        <span>
                            <h2>{label}</h2>
                            <p>{description}</p>
                        </span>
                        <span aria-hidden="true" className="material-symbols-outlined">
                            arrow_forward
                        </span>
                    </a>
                ))}
            </div>
            <section className="special-grid" aria-labelledby="shared-context-heading">
                <h2 className="sr-only" id="shared-context-heading">
                    Không gian dùng chung
                </h2>
                <a className="special-card" href="/projects">
                    <strong>Dự án</strong>
                    <span>Nhóm các Việc theo một kết quả cần hoàn thành.</span>
                </a>
                <a className="special-card" href="/calendar">
                    <strong>Lịch</strong>
                    <span>Xem Sự kiện và Việc đã lên lịch.</span>
                </a>
                <a className="special-card" href="/knowledge">
                    <strong>Ghi chú</strong>
                    <span>Lưu thông tin và liên kết với Việc hoặc Dự án.</span>
                </a>
            </section>
        </div>
    );
}
