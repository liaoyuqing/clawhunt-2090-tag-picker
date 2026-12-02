import { buildTagClass, normalizeTagSize, normalizeTagType, TAG_PALETTE } from './style';

Component({
  options: { multipleSlots: true, addGlobalClass: true },
  properties: {
    type: { type: String, value: 'industry' },
    size: { type: String, value: 'medium' },
    closable: { type: Boolean, value: false },
    selected: { type: Boolean, value: false },
    disabled: { type: Boolean, value: false },
  },
  data: {
    tagClass: 'tag tag--industry tag--medium',
    palette: TAG_PALETTE.industry,
  },
  observers: {
    'type, size, selected, disabled': function (this: any) { this.refresh(); },
  },
  lifetimes: {
    attached(this: any) { this.refresh(); },
  },
  methods: {
    refresh(this: any) {
      const type = normalizeTagType(this.data.type);
      const size = normalizeTagSize(this.data.size);
      this.setData({
        tagClass: buildTagClass({ type, size, selected: this.data.selected, disabled: this.data.disabled }),
        palette: TAG_PALETTE[type],
      });
    },
    onTap(this: any) {
      this.triggerEvent('click', {
        type: this.data.type,
        selected: this.data.selected,
        disabled: this.data.disabled,
      });
    },
    onClose(this: any) {
      this.triggerEvent('close', { type: this.data.type });
    },
  },
});
