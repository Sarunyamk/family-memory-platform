export type RememberDeviceFieldProps = {
  id: string;
  name?: string;
  defaultChecked?: boolean;
};

export function RememberDeviceField({
  id,
  name = "rememberDevice",
  defaultChecked = false,
}: RememberDeviceFieldProps) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-12 cursor-pointer items-center gap-3 text-body text-foreground"
    >
      <input
        id={id}
        name={name}
        type="checkbox"
        defaultChecked={defaultChecked}
        className="size-5 shrink-0 rounded border-input-border accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      />
      <span className="flex flex-col">
        <span>จำอุปกรณ์นี้</span>
        <span className="text-meta text-muted">ใช้บนอุปกรณ์ส่วนตัวเท่านั้น</span>
      </span>
    </label>
  );
}
