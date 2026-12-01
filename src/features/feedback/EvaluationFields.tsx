import { SavedText, SaveStatus } from "../../components/SavedField";
import { useDraft } from "../../lib/use-draft";
import type { categories, CategoryId } from "../../lib/categories";
import type { CategoryEvaluation } from "../../lib/notes";
import { attainment } from "../goals/rules";
import { evaluationsKey } from "./queries";
import { writeEvaluation } from "./repository";

type Props = {
  week: string;
  category: (typeof categories)[number];
  entry?: CategoryEvaluation;
  actual: number;
  target?: number;
};

function Satisfaction({
  week,
  categoryId,
  record,
  stored,
}: {
  week: string;
  categoryId: CategoryId;
  record: string;
  stored?: CategoryEvaluation["satisfaction"];
}) {
  const draft = useDraft(
    record + ":satisfaction",
    record,
    stored ?? "",
    (value) => {
      const satisfaction =
        value === "상" || value === "중" || value === "하" ? value : undefined;
      return writeEvaluation(week, categoryId, { satisfaction });
    },
    evaluationsKey(week),
  );

  return (
    <div>
      <label className="flex items-center gap-2 text-sm">
        만족도
        <select
          className="rounded-control border border-divider px-2 py-1"
          value={draft.value}
          onChange={(event) => {
            draft.change(event.currentTarget.value, "manual");
            void draft.flush();
          }}
        >
          <option value="">미선택</option>
          <option>상</option>
          <option>중</option>
          <option>하</option>
        </select>
      </label>
      <SaveStatus
        status={draft.status}
        error={draft.error}
        retry={draft.flush}
      />
    </div>
  );
}

export function EvaluationFields({
  week,
  category,
  entry,
  actual,
  target,
}: Props) {
  const record = "evaluation:" + week + ":" + category.id;
  const next =
    category.evaluation === "usage" ? "improvement" : "nextApplication";

  return (
    <section
      aria-label={category.name + " 평가"}
      className="grid gap-3 border-t border-divider py-3 md:grid-cols-[148px_minmax(0,1fr)]"
    >
      <div>
        <h3 className="font-semibold">{category.name}</h3>
        <p className="text-sm text-secondary">실제 {actual}시간</p>
        {category.evaluation === "goal" && (
          <>
            <p className="text-sm text-secondary">
              목표 {target === undefined ? "—" : target + "시간"}
            </p>
            <p className="text-sm text-secondary">
              달성률 {attainment(actual, target)}
            </p>
          </>
        )}
        {category.evaluation === "usage" && (
          <p className="text-sm text-secondary">
            주간 사용 비율 {Number(((actual / 168) * 100).toFixed(1))}%
          </p>
        )}
      </div>
      <div className="grid gap-3">
        {category.evaluation === "satisfaction" && (
          <Satisfaction
            week={week}
            categoryId={category.id}
            record={record}
            stored={entry?.satisfaction}
          />
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <SavedText
            id={record + ":cause"}
            record={record}
            label="원인 분석"
            stored={entry?.cause}
            queryKey={evaluationsKey(week)}
            write={(cause) => writeEvaluation(week, category.id, { cause })}
          />
          <SavedText
            id={record + ":" + next}
            record={record}
            label={next === "improvement" ? "개선 방법" : "다음 주 적용점"}
            stored={entry?.[next]}
            queryKey={evaluationsKey(week)}
            write={(value) =>
              writeEvaluation(week, category.id, { [next]: value })
            }
          />
        </div>
      </div>
    </section>
  );
}
