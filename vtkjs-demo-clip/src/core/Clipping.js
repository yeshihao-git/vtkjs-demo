import vtkPlane from '@kitware/vtk.js/Common/DataModel/Plane';
import { useSectionStore } from './SectionStore';

// 实际进行剖切的类
export class Clipping {
  constructor() {
    this.sectionStore = useSectionStore();
    this.blockActorEntries = null; // 收集 mapper，与 inteCAE 不同，需修改
    this.renderWindow = null;

    this.sectionPlanes = {
      X: vtkPlane.newInstance({ origin: [0, 0, 0], normal: [1, 0, 0] }),
      Y: vtkPlane.newInstance({ origin: [0, 0, 0], normal: [0, 1, 0] }),
      Z: vtkPlane.newInstance({ origin: [0, 0, 0], normal: [0, 0, 1] }),
    };
  }

  init(blockActorEntries, renderWindow) {
    this.blockActorEntries = blockActorEntries;
    this.renderWindow = renderWindow;
  }

  // 更新所有 mapper 的裁剪平面，根据 sectionStore 当前状态
  apply() {
    if (!this.renderWindow) return;

    Object.keys(this.sectionPlanes).forEach(axis => {
      const enabled = this.sectionStore.axisEnabled(axis);
      const reversed = this.sectionStore.axisReversed(axis);
      const pos = this.sectionStore.getAxisPosition(axis);
      const plane = this.sectionPlanes[axis];

      // 更新平面参数
      const origin = [0, 0, 0];
      const axisIndex = axis === 'X' ? 0 : axis === 'Y' ? 1 : 2;
      origin[axisIndex] = pos;
      plane.setOrigin(...origin);
      const storeNormal = [...this.sectionStore.getAxisNormal(axis)];
      if (reversed) {
        storeNormal[axisIndex] = -storeNormal[axisIndex];
      }
      plane.setNormal(...storeNormal);

      // 收集所有 mapper
      const allMappers = [];
      if (this.blockActorEntries) {
        this.blockActorEntries.forEach(mapper => {
          if (mapper) allMappers.push(mapper);
        });
      }

      allMappers.forEach(mapper => {
        const hasPlane = mapper.getClippingPlanes().includes(plane);
        if (enabled) {
          if (hasPlane) {
            mapper.removeClippingPlane(plane);
          }
          mapper.addClippingPlane(plane);
          mapper.modified();
        } else if (hasPlane) {
          mapper.removeClippingPlane(plane);
          mapper.modified();
        }
      });
    });

    this.renderWindow.render();
  }

  // 清理所有 mapper 上的裁剪平面
  clearAll() {
    if (!this.blockActorEntries) return;

    this.blockActorEntries.forEach(entry => {
      if (entry.surfaceMapper) {
        entry.surfaceMapper.removeAllClippingPlanes();
      }
      if (entry.edgeMapper) {
        entry.edgeMapper.removeAllClippingPlanes();
      }
    });
  }

  destroy() {
    this.clearAll();
    Object.values(this.sectionPlanes).forEach(plane => plane.delete());
    this.sectionPlanes = { X: null, Y: null, Z: null };
    this.blockActorEntries = null;
    this.renderWindow = null;
  }
}
