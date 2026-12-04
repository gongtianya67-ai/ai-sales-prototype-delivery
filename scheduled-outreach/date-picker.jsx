import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider, DatePicker, TimePicker } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/zh-cn';

dayjs.extend(customParseFormat);
dayjs.locale('zh-cn');

const format = 'YYYY-MM-DD HH:mm:ss';
const storageFormat = 'YYYY-MM-DDTHH:mm:ss';
const seconds = Array.from({ length: 60 }, (_, index) => index);
const hours = seconds.slice(0, 24);

function beijingNow() {
  return dayjs(new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 19), storageFormat);
}

function TriggerDatePicker({ initialValue, onChange, popupHost }) {
  const [value, setValue] = useState(() => initialValue ? dayjs(initialValue, storageFormat) : null);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(beijingNow);

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setCurrent(beijingNow()), 1000);
    return () => clearInterval(timer);
  }, [open]);

  function disabledTime(date) {
    if (!date || !date.isSame(current, 'day')) return {};
    return {
      disabledHours: () => hours.filter((hour) => hour < current.hour()),
      disabledMinutes: (hour) => hour === current.hour() ? seconds.filter((minute) => minute < current.minute()) : [],
      disabledSeconds: (hour, minute) => hour === current.hour() && minute === current.minute()
        ? seconds.filter((second) => second <= current.second()) : [],
    };
  }

  return (
    <ConfigProvider locale={zhCN} theme={{ token: { colorPrimary: '#1677ff', borderRadiusLG: 12, controlHeightLG: 40 } }}>
      <DatePicker
        id="wizard-date"
        size="large"
        className="wizard-trigger-picker"
        classNames={{ popup: { root: 'wizard-trigger-popup' } }}
        placeholder="请选择日期"
        aria-describedby="wizard-error"
        format={format}
        value={value}
        open={open}
        onOpenChange={(next) => { setCurrent(beijingNow()); setOpen(next); }}
        defaultPickerValue={beijingNow()}
        disabledDate={(date) => date.isBefore(current, 'day')}
        disabledTime={disabledTime}
        showNow={false}
        showTime={{ defaultOpenValue: current.add(1, 'second') }}
        getPopupContainer={() => popupHost}
        onChange={(next) => {
          const schedule = next ? next.format(storageFormat) : '';
          if (schedule && !(Date.parse(schedule + '+08:00') > Date.now())) {
            onChange('', true);
            setValue(null);
            return;
          }
          setValue(next);
          onChange(schedule, false);
        }}
      />
    </ConfigProvider>
  );
}

window.mountOutreachTriggerDatePicker = (element, options) => {
  const root = createRoot(element);
  root.render(<TriggerDatePicker {...options} />);
  return () => root.unmount();
};

function RuleTimePicker({ id, initialValue, readOnly, popupHost, onChange }) {
  const format = 'HH:mm';
  const [value, setValue] = useState(() => initialValue ? dayjs(initialValue, format, true) : null);
  return (
    <ConfigProvider locale={zhCN} theme={{ token: { colorPrimary: '#1677ff', borderRadius: 12, controlHeight: 40 } }}>
      <TimePicker
        id={id}
        className="rule-time-picker"
        classNames={{ popup: { root: 'rule-time-popup' } }}
        format={format}
        value={value}
        defaultOpenValue={dayjs('00:00', format)}
        placeholder="请选择时间"
        disabled={readOnly}
        showNow={false}
        getPopupContainer={() => popupHost}
        onChange={(next) => {
          setValue(next);
          onChange(next ? next.format(format) : '');
        }}
      />
    </ConfigProvider>
  );
}

window.mountOutreachRuleTimePicker = (element, options) => {
  const root = createRoot(element);
  root.render(<RuleTimePicker {...options} />);
  return () => root.unmount();
};

function RecipientRangePicker({ from, to, popupHost, onChange, arrow, calendar }) {
  const dateFormat = 'YYYY-MM-DD';
  const [value, setValue] = useState(() => [
    from ? dayjs(from, dateFormat) : null,
    to ? dayjs(to, dateFormat) : null,
  ]);
  const activeRange = useRef('start');
  const validEnd = (start, end) => !end || (start &&
    !end.isBefore(start, 'day') && !end.isAfter(start.add(30, 'day'), 'day'));
  const updateRange = (dates) => {
    const [start, end] = dates ?? [null, null];
    const nextEnd = validEnd(start, end) ? end : null;
    setValue([start, nextEnd]);
    onChange(start?.format(dateFormat) ?? '', nextEnd?.format(dateFormat) ?? '');
  };
  return (
    <ConfigProvider locale={zhCN} theme={{ token: { colorPrimary: '#1677ff', borderRadiusLG: 12, controlHeightLG: 40 } }}>
      <DatePicker.RangePicker
        className="recipient-control recipient-range-picker"
        size="large"
        id={{ start: 'target-added-from', end: 'target-added-to' }}
        placeholder={['选择日期', '选择日期']}
        format="YYYY/MM/DD"
        allowEmpty={[false, true]}
        inputReadOnly
        order={false}
        onFocus={(_, { range }) => { activeRange.current = range; }}
        disabledDate={(date, { from: anchor }) => activeRange.current === 'end' &&
          !validEnd(anchor ?? value[0], date)}
        separator={<img src={arrow} alt="" width="16" height="16" />}
        suffixIcon={<img src={calendar} alt="" width="16" height="16" />}
        value={value}
        getPopupContainer={() => popupHost}
        onCalendarChange={updateRange}
        onChange={updateRange}
      />
    </ConfigProvider>
  );
}

window.mountOutreachRecipientRangePicker = (element, options) => {
  const root = createRoot(element);
  root.render(<RecipientRangePicker {...options} />);
  return () => root.unmount();
};
