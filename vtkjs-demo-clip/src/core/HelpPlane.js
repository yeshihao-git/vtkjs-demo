import vtkPlaneSource from "@kitware/vtk.js/Filters/Sources/PlaneSource";
import vtkActor from "@kitware/vtk.js/Rendering/Core/Actor";
import vtkMapper from "@kitware/vtk.js/Rendering/Core/Mapper";
import vtkCellPicker from "@kitware/vtk.js/Rendering/Core/CellPicker";
import { useSectionStore } from "./SectionStore";

// 参考平面
export class HelpPlane {
  constructor(interactor, renderer, controlBall) {
    this.helpPlanes = {
      X: vtkPlaneSource.newInstance({origin: [0,-1,-1], point1: [0, 1, -1], point2: [0, -1,1]}),
      Y: vtkPlaneSource.newInstance({origin: [-1,0,-1], point1: [1, 0, -1], point2: [-1, 0, 1]}),
      Z: vtkPlaneSource.newInstance({origin: [-1,-1,0], point1: [1, -1, 0], point2: [-1, 1, 0]}),
    };
    
    this.helpPlaneActors = {
      X: null,
      Y: null,
      Z: null,
    };

    this.interactor = interactor;
    this.renderer = renderer;
    this.controlBall = controlBall;
    this.sectionStore = useSectionStore();

    this.picker = vtkCellPicker.newInstance();

    this.init();
    this.configHelpPlanes();
    this.initPicker();
  }

  init() {
    Object.keys(this.helpPlanes).forEach(axis => {
      const mapper = vtkMapper.newInstance();
      const actor = vtkActor.newInstance();
      mapper.setInputConnection(this.helpPlanes[axis].getOutputPort());
      actor.setMapper(mapper);
      this.helpPlaneActors[axis] = actor;
    });
  }

  configHelpPlanes() {
    Object.keys(this.helpPlaneActors).forEach(axis => {
      this.helpPlaneActors[axis].getProperty().setColor(1, 0, 0);
      this.helpPlaneActors[axis].getProperty().setOpacity(0.3);
    })
  }

  // 初始化拾取器
  initPicker() {
    this.interactor.onRightButtonPress((callData) => {
      const {x,y} = callData.position;
      this.picker.pick([x,y,0], this.renderer);
      const actors = this.picker.getActors();

      if (actors.length === 0) {
        this.controlBall.hide();
        return;
      }

      const actor = actors[0];

      Object.keys(this.helpPlaneActors).forEach(axis => {
        if (actor === this.helpPlaneActors[axis]) {
          console.log('click plane: ', axis);
          this.sectionStore.setActiveAxis(axis);
          this.controlBall.setPosition(axis);
          this.controlBall.show();
        }
      });
    })
  }

  // 同步更新帮助平面位置（支持平移和旋转）
  updatePosition(axis) {
    const pos = this.sectionStore.getAxisPosition(axis);
    const normal = [...this.sectionStore.getAxisNormal(axis)]; 
    const reversed = this.sectionStore.axisReversed(axis);
    const plane = this.helpPlanes[axis];

    const axisIndex = axis === 'X' ? 0 : axis === 'Y' ? 1 : 2;
    if (reversed) {
      normal[axisIndex] = -normal[axisIndex];
    }
    const center = [0, 0, 0];
    center[axisIndex] = pos;

    // 在平面上计算两个正交单位向量
    const arbitrary = axisIndex === 0 ? [0, 1, 0] : [1, 0, 0];
    const u = cross(arbitrary, normal);
    normalize(u);
    const v = cross(normal, u);
    normalize(v);

    plane.setOrigin([
      center[0] - u[0] - v[0],
      center[1] - u[1] - v[1],
      center[2] - u[2] - v[2],
    ]);
    plane.setPoint1([
      center[0] - u[0] + v[0],
      center[1] - u[1] + v[1],
      center[2] - u[2] + v[2],
    ]);
    plane.setPoint2([
      center[0] + u[0] - v[0],
      center[1] + u[1] - v[1],
      center[2] + u[2] - v[2],
    ]);

    plane.modified();
  }
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalize(v) {
  const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  if (len > 0) {
    v[0] /= len;
    v[1] /= len;
    v[2] /= len;
  }
}