import { useRef, useState } from "react";
import type { FormEvent } from "react";
import type {
  CourseInput,
  CourseErrors,
  SaveCourseResult,
} from "../api/courses.ts";

type CourseFormProps = {
  initial?: CourseInput;
  onSave: (input: CourseInput) => Promise<SaveCourseResult>;
  onSuccess: (id: number) => void;
  buttonLabel: string;
};

const emptyInput: CourseInput = {
  code: "",
  name: "",
  teacher: "",
  day: 1,
  period: null,
  room: "",
  credits: null,
  required: false,
};

const inputClass =
  "w-full rounded border border-slate-300 bg-white px-3 py-2";

function FieldError({
  messages,
}: {
  messages?: string[];
}) {
  return (
    <>
      {messages?.map((message, index) => (
        <p
          key={index}
          className="mt-1 text-sm text-red-600"
        >
          {message}
        </p>
      ))}
    </>
  );
}

function toNumber(value: string): number | null {
  return value === "" ? null : Number(value);
}

export function CourseForm({
  initial,
  onSave,
  onSuccess,
  buttonLabel,
}: CourseFormProps) {
  const [form, setForm] = useState<CourseInput>(
    initial ?? emptyInput
  );

  const [errors, setErrors] =
    useState<CourseErrors>({});

  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);

  function change<K extends keyof CourseInput>(
    field: K,
    value: CourseInput[K]
  ) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (sendingRef.current) return;

    sendingRef.current = true;
    setSending(true);
    setErrors({});
    setMessage("");

    try {
      const result = await onSave({
        ...form,
        teacher:
          form.teacher === "" ? null : form.teacher,
      });

      if (result.ok) {
        onSuccess(result.data.id);
        return;
      }

      if (result.reason === "validation") {
        setErrors(result.errors);
        return;
      }

      if (result.reason === "notFound") {
        setMessage("授業が見つかりません");
        return;
      }

      setMessage("授業を保存できませんでした");
    } catch {
      setMessage("授業を保存できませんでした");
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl space-y-5 rounded-lg border bg-white p-6"
    >
      <div>
        <label
          htmlFor="code"
          className="mb-1 block font-bold"
        >
          授業コード
        </label>

        <input
          id="code"
          name="code"
          required
          pattern="[A-Z]{2,3}[0-9]{3}"
          maxLength={6}
          value={form.code}
          onChange={(e) =>
            change("code", e.target.value)
          }
          className={inputClass}
          placeholder="CS101"
        />

        <FieldError messages={errors.code} />
      </div>

      <div>
        <label
          htmlFor="name"
          className="mb-1 block font-bold"
        >
          授業名
        </label>

        <input
          id="name"
          name="name"
          required
          maxLength={100}
          value={form.name}
          onChange={(e) =>
            change("name", e.target.value)
          }
          className={inputClass}
        />

        <FieldError messages={errors.name} />
      </div>

      <div>
        <label
          htmlFor="teacher"
          className="mb-1 block font-bold"
        >
          担当
        </label>

        <input
          id="teacher"
          name="teacher"
          maxLength={50}
          value={form.teacher ?? ""}
          onChange={(e) =>
            change("teacher", e.target.value)
          }
          className={inputClass}
        />

        <FieldError messages={errors.teacher} />
      </div>

      <div>
        <label
          htmlFor="day"
          className="mb-1 block font-bold"
        >
          曜日
        </label>

        <select
          id="day"
          name="day"
          required
          value={form.day ?? ""}
          onChange={(e) =>
            change("day", toNumber(e.target.value))
          }
          className={inputClass}
        >
          <option value="">選択してください</option>
          <option value="1">月曜日</option>
          <option value="2">火曜日</option>
          <option value="3">水曜日</option>
          <option value="4">木曜日</option>
          <option value="5">金曜日</option>
        </select>

        <FieldError messages={errors.day} />
      </div>

      <div>
        <label
          htmlFor="period"
          className="mb-1 block font-bold"
        >
          時限
        </label>

        <input
          id="period"
          name="period"
          type="number"
          required
          min={1}
          max={6}
          step={1}
          value={form.period ?? ""}
          onChange={(e) =>
            change("period", toNumber(e.target.value))
          }
          className={inputClass}
        />

        <FieldError messages={errors.period} />
      </div>

      <div>
        <label
          htmlFor="room"
          className="mb-1 block font-bold"
        >
          教室
        </label>

        <input
          id="room"
          name="room"
          required
          value={form.room}
          onChange={(e) =>
            change("room", e.target.value)
          }
          className={inputClass}
          placeholder="J201"
        />

        <FieldError messages={errors.room} />
      </div>

      <div>
        <label
          htmlFor="credits"
          className="mb-1 block font-bold"
        >
          単位
        </label>

        <input
          id="credits"
          name="credits"
          type="number"
          required
          min={1}
          max={4}
          step={1}
          value={form.credits ?? ""}
          onChange={(e) =>
            change("credits", toNumber(e.target.value))
          }
          className={inputClass}
        />

        <FieldError messages={errors.credits} />
      </div>

      <div>
        <label
          htmlFor="required"
          className="flex items-center gap-2 font-bold"
        >
          <input
            id="required"
            name="required"
            type="checkbox"
            checked={form.required}
            onChange={(e) =>
              change("required", e.target.checked)
            }
          />
          必修
        </label>

        <FieldError messages={errors.required} />
      </div>

      {message && (
        <p className="text-red-600">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="rounded bg-blue-600 px-6 py-3 font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {sending ? "送信中..." : buttonLabel}
      </button>
    </form>
  );
}
