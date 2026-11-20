import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/shared/ui/modal";
import { FormInput } from "@/shared/ui/form";
import { PK_PHONE } from "@/shared/lib/fee-utils";
import type { Student } from "@/shared/lib/types";
import { useClassSections, useSaveStudent } from "../hooks";

const blank = {
  fullName: "",
  rollNumber: "",
  classSection: "",
  monthlyFee: "",
  guardianName: "",
  guardianContact: "",
};
type Form = typeof blank;

export function StudentFormDialog({
  open,
  student,
  onOpenChange,
}: {
  open: boolean;
  student?: Student | null;
  onOpenChange: (o: boolean) => void;
}) {
  const save = useSaveStudent();
  const classSections = useClassSections();
  const [f, setF] = useState<Form>(blank);
  const [errs, setErrs] = useState<Partial<Record<keyof Form, string>>>({});
  useEffect(() => {
    if (open) {
      setF(student ? { ...student, monthlyFee: String(student.monthlyFee) } : blank);
      setErrs({});
    }
  }, [open, student]);
  const bind = (k: keyof Form) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setF({ ...f, [k]: e.target.value });
      setErrs({ ...errs, [k]: undefined });
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errs = {};
    (Object.keys(blank) as (keyof Form)[]).forEach((k) => {
      if (!f[k].trim()) er[k] = "This field is required";
    });
    if (f.guardianContact && !PK_PHONE.test(f.guardianContact.trim()))
      er.guardianContact = "Use format 03XX-XXXXXXX";
    if (f.monthlyFee && !(Number(f.monthlyFee) > 0))
      er.monthlyFee = "Fee must be a positive number";
    setErrs(er);
    if (Object.keys(er).length) return;
    save.mutate(
      {
        ...f,
        id: student?.id,
        fullName: f.fullName.trim(),
        rollNumber: f.rollNumber.trim(),
        guardianContact: f.guardianContact.trim(),
        monthlyFee: Number(f.monthlyFee),
      },
      {
        onSuccess: () => {
          toast.success(student ? "Student updated" : "Student added", { description: f.fullName });
          onOpenChange(false);
        },
        onError: (err) => {
          if (err.message.includes("Roll")) setErrs({ rollNumber: err.message });
          else toast.error(err.message);
        },
      },
    );
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={student ? "Edit Student" : "Add Student"}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormInput
          id="fullName"
          label="Full Name"
          error={errs.fullName}
          placeholder="Ayesha Khan"
          {...bind("fullName")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            id="rollNumber"
            label="Roll Number"
            error={errs.rollNumber}
            placeholder="IGS-1050"
            {...bind("rollNumber")}
          />
          <FormInput
            id="classSection"
            label="Class / Section"
            error={errs.classSection}
            placeholder="e.g. Class 6-A"
            list="class-section-options"
            {...bind("classSection")}
          />
          <datalist id="class-section-options">
            {classSections.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <FormInput
            id="monthlyFee"
            type="number"
            label="Monthly Fee (PKR)"
            error={errs.monthlyFee}
            placeholder="7000"
            {...bind("monthlyFee")}
          />
          <FormInput
            id="guardianName"
            label="Guardian Name"
            error={errs.guardianName}
            placeholder="Tariq Khan"
            {...bind("guardianName")}
          />
        </div>
        <FormInput
          id="guardianContact"
          label="Guardian Contact"
          error={errs.guardianContact}
          placeholder="0300-1234567"
          {...bind("guardianContact")}
        />
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:w-auto" disabled={save.isPending}>
            {save.isPending ? "Saving…" : student ? "Save Changes" : "Add Student"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
