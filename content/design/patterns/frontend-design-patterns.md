---
title: "前端常用设计模式"
date: 2025-07-22
order: 2
---

## [b站课程](https://www.bilibili.com/video/BV1WSC1YJEmT)

22 节，每节课 5-8 分钟

## [远程仓库](https://gitee.com/fe_3_0/design-pattern)

## 设计原则

培养设计思想，使得编程思路更加清晰，面对复杂业务时更加游刃有余。一些大型的复杂系统融入了这些设计思想，掌握设计模式能够更好的理解这些系统。同时能够丰富简历，是进击大厂的一大助力

1. 单一职责原则 - single responsibility principle - SRP
2. 开放封闭原则 - open closed principle - OCP
3. 里氏替换原则 - Liskov substitution principle - LSP
4. 接口隔离原则 - interface segregation principle - ISP
5. 依赖倒转原则 - dependency inversion principle - DIP

   1. 面向接口编程而不是面向实现编程
   2. 经典 - springboot框架

这五个原则首字母 solid . 5大原则

---

1. 迪米特法则 - DP
2. 合成复用原则  - CSP

### 单一职责原则 - SRP

单一职责 - 一个对象只做一件事

#### 违背单一职责

- 副作用
- 架构上分层会比较困难

```js
/**
 *  修改用户名称、修改用户的密码
 * 未来, 希望同时修改用户名和邮箱的时候加代码
 * 很容易写成面条式的代码
 */
class UserOptions {
  updateUserInfo(user, type) {
    if (type === "username") {
      this.user.username = user.username;
    } else if (type === "password") {
      if (this.validate) {
        this.user.userpassword = user.userpassword;
      }
    } else if (type === "usernameAndEmail") {
      this.user.username = user.username;
      this.user.email = user.email;
    }
  }
}

const userOpts = new UserOptions();
userOpts.updateUserInfo(
  {
    username: "张三",
  },
  "username"
);

/**
 * 单一职责的好处
 * 结构清晰, 利于扩展
 */
class userOptionsSRP {
  // 做了分层
  updateUserInfo(type) {
    // 控制修改那些策略
  }

  // 具体的修改逻辑
  updateUserEmail(email) {
    this.email = email;
  }

  updateUserName(username) {
    this.username = username;
  }

  updatePassword(password) {
    this.password = password;
  }
}

const userOpts2 = new userOptionsSRP();
userOpts2.updateUserName("张三");
userOpts2.updatePassword("123456");

```

#### 什么时候解耦

1. 如果两个职责在修改的时候同时变化，不必解耦
2. 如果未来可能独立服用，可以考虑单一职责
3. SRP 不是万能的，滥用会导致代码量增加。不合理的设计会增加复杂度。成为过度设计

### 开放封闭原则 - OCP

对扩展开放，对修改封闭

在设计一个功能时，考虑让核心功能是一个扩展的逻辑，而不是修改的逻辑

- slot
- compose (函数组合)
- webpack (插件), redux (插件), axios (截断器)

```js
const process = (before, after) => {
  if (before) {
    console.log("this is a before logic");
  }
  console.log("this is a cpmplex process");
  if (before) {
    console.log("this is a after logic");
  }
};

// 新的需求，在 process 之前增加一些 before 的能力，after 的能力

const new_process = () => {
  console.log("this is a cpmplex process");
};

const compose =
  ({ beforeFn, afterFn }) =>
  (fn) => {
    return function () {
      beforeFn && beforeFn();
      fn();
      afterFn && afterFn();
    };
  };

const composeProcess = compose({
  beforeFn: () => {
    console.log("this is a before logic");
  },
  afterFn: () => {
    console.log("this is a after logic");
  },
})(new_process);

composeProcess()

```

### 里氏替换原则 - LSP

超类的对象必须能够被其子类的对象替换，而不会影响正确性

```js
// region bad case
// class Animal {}

// // 实现一个统一的 eat 方法

// class Cat extends Animal {
//   eatFish() {
//     console.log("I am eating fish..");
//   }
// }

// class Dog extends Animal {
//   eatMeat() {
//     console.log("I am eating meat..");
//   }
// }

// function eat(animal) {
//   if (animal instanceof Cat) {
//     new Cat().eatFish();
//   } else if (animal instanceof Dog) {
//     new Dog().eatMeat();
//   }
// }

// eat(new Cat());
// eat(new Dog());
// endregion

// region good case
class Animal {
  eat() {}
}

class Cat {
  eat() {
    console.log("I am eating fish..");
  }
}

class Dog {
  eat() {
    console.log("I am eating meat..");
  }
}

function eat(animal) {
  animal.eat();
}

eat(new Cat());
eat(new Dog());
// endregion
```

1. 在设计子类的时候，可以完整的继承父类的职责，而不是去修改
2. 组合的方式可能优于继承
3. 多考虑多态逻辑的实现和应用

### 接口隔离原则 - ISP

尽量减少接口之间的耦合存在，在大型的软件架构设计中，多个接口的组合使用优于一个大而全的接口

1. 接口尽量小
2. 接口要高内聚

```js
// region good case
// class Vehicle {
//   drive() {
//     console.log("I can drive");
//   }

//   fly() {
//     console.log("I can fly");
//   }
// }

// class Car extends Vehicle {
//   drive() {
//     console.log("I am car, I can drive");
//   }

//   fly() {
//     console.log("I am car, I can not fly");
//   }
// }

// class Plane extends Vehicle {
//   drive() {
//     console.log("I am plane, I can not drive");
//   }

//   fly() {
//     console.log("I am plane, I can fly");
//   }
// }
// endregion

// region bad case
class Vehicle {}

// 考虑再加一层
// class VehicleCanDrive {
//   drive() {
//     console.log("I can drive");
//   }
// }
// class VehicleCanDrive {
//   fly() {
//     console.log("I can fly");
//   }
// }

class Car extends Vehicle {
  drive() {
    console.log("I am car, I can drive");
  }
}

class Plane extends Vehicle {
  fly() {
    console.log("I am plane, I can fly");
  }
}
// endregion

new Car().fly();

```

### 依赖倒转原则 - DIP

依赖倒转原则的核心是减少高层模块和底层模块之间的耦合

- 高层模块不应该直接依赖底层模块，两者都应该依赖于抽象
- 抽象不应该依赖于细节，细节应该依赖于抽象

```js
// region 高层模块 bad case
// class MessageService {
//   constructor() {
//     this.emailSender = new EmailSender();
//     this.IMSender = new IMSender();
//   }

//   sendingEmail(message) {
//     this.emailSender.send(message);
//   }

//   sendingIM(message) {
//     this.IMSender.send(message);
//   }
// }
// endregion

// region 高层模块 good case
class MessageService {
  constructor(sender) {
    this.sender = sender;
  }

  // 没有在 sendMessage 中去明确实现细节，只有抽象
  sendMessage(message) {
    this.sender.send(message);
  }
}
// endregion

// 底层模块
// 抽象类
class MessageSender {
  send() {
    throw new Error();
  }
}

class EmailSender extends MessageSender {
  send(message) {
    console.log(`using email sending msg: ${message}`);
  }
}

class IMSender extends MessageSender {
  send(message) {
    console.log(`using IM sending msg: ${message}`);
  }
}

new MessageService(new EmailSender()).sendMessage("hello");
new MessageService(new IMSender()).sendMessage("hello~~");

```

## 三种类型

1. 创建型

   1. 工厂、单例、建造者等
2. 结构型

   1. 适配器、代理等在结构上发挥作用
3. 行为型

## 设计模式实践

### 创建型

1. 构造器模式

分步骤构造一个复杂的对象

对象实例的可变性

1. 简单工厂模式

构造器本身的可变性

将创建对象的过程进行一个单独的封装

## 课外补充

### 对于抽象的理解 - OOP编程思想中的重要思想

JavaScript本身不直接支持抽象类和接口，但可通过特定模式模拟其核心特性

1. 抽象类（Abstract Class）

抽象类用于定义部分实现的基类，不可直接实例化。需子类继承并实现抽象方法

1. 原生 js 实现

```js
// 在构造函数中检查 new.target (指向实际被 new 的类)，若为抽象类则抛出错误。未实现的抽象方法在调用时抛出异常
class Animal {
  constructor() {
    if (new.target === Animal) {
      throw new Error("抽象类不可实例化");
    }
  }
  speak() {
    throw new Error("抽象方法 speak 必须由子类实现");
  }
}

class Dog extends Animal {
  // 如果不实现直接调用抽象类的 speak 方法则报错
  speak() {
    console.log("woof!");
  }
}

// const animal = new Animal(); // [ new.target === Animal ] 报错

const dog = new Dog();
dog.speak();
```

1. ts 原生支持

```ts
abstract class Shape {
  abstract area(): number; // 抽象方法
  display(): void {
    // 具体方法
    console.log(`Area: ${this.area()}`);
  }
}

class Circle extends Shape {
  constructor(private radius: number) {
    super();
  }
  area() {
    return Math.PI * this.radius ** 2;
  }
}

const circle = new Circle(5);
circle.display()
```

1. 接口（Interface）

接口定义纯契约（方法签名/属性类型），无具体实现，类需显示声明遵循接口

1. 原生 js 模拟：鸭式辩型法

若对象拥有接口声明的全部方法，则视为实现该接口

```ts
/**
 * 定义接口类
 * 用于存储接口名称和方法列表
 * @param {*} name
 * @param {*} methods
 */
function Interface(name, methods) {
  if (arguments.length !== 2) {
    throw new Error("接口参数必须为两个：名称和方法数组");
  }
  this.name = name;
  this.methods = [];
  methods.forEach((method) => {
    if (typeof method !== "string") {
      throw new Error("方法名必须是字符串");
    }
    this.methods.push(method);
  });
}

/**
 * 添加静态方法 ensureImplements，检查对象是否实现指定接口
 * 遍历接口方法列表，验证对象是否存在同名且类型为函数的方法
 * @param {*} object
 * @param  {...any} interfaces
 */
Interface.ensureImplements = function (object, ...interfaces) {
  interfaces.forEach((intf) => {
    if (intf.constructor !== Interface) {
      throw new Error("参数必须为接口实例");
    }
    intf.methods.forEach((methodName) => {
      if (!object[methodName] || typeof object[methodName] !== "function") {
        throw new Error(`对象未实现接口 ${intf.name} 的方法: ${methodName}`);
      }
    });
  });
};

// region 定义接口和实现类
// 定义接口
const Movable = new Interface("Movable", ["move"]);
const Drawable = new Interface("Drawable", ["draw"]);

// 实现类
class Circle {
  move() {
    console.log("移动圆形");
  }
  draw() {
    console.log("绘制圆形");
  }
}

class Square {
  move() {
    console.log("移动方形");
  }
  // 未实现 draw() 方法
}
// endregion

// region 运行时验证
const circle = new Circle();
const square = new Square();

Interface.ensureImplements(circle, Movable, Drawable); // 验证通过
Interface.ensureImplements(square, Movable, Drawable); // 抛出错误：未实现 draw
// endregion

```

1. ts 原生支持

```ts
interface Flyable {
  fly(): void;
}

class Bird implements Flyable {
  fly() {
    console.log("Flying...");
  }
}
```

1. 接口和抽象类的区别

| 特性 | 接口 | 抽象类 |
| --- | --- | --- |
| 定义 | 行为契约（描述对象应具备的方法，无实现） | 部分实现的类（可包含抽象方法和具体方法） |
| 实例化 | ❌ 不可实例化 | ❌ 不可直接实例化（需子类继承） |
| 设计哲学 | 自上而下（先定义规范，后实现） | 自下而上（从具体类抽取共性） |
| 核心关系 | has-a（具备某种能力，如 Flyable） | is-a（属于某种类别，如 Animal） |

| 维度 | 接口 | 抽象类 |
| --- | --- | --- |
| 方法实现 | 仅声明方法签名（无实现） | 可包含抽象方法 + 具体方法实现 |
| 状态管理 | ❌ 无实例字段 | ✅ 可包含实例字段和状态 |
| 继承/实现 | ✅ 多实现（通过组合多个接口） | ❌ 单继承（仅一个父类） |
| 构造函数 | ❌ 不支持 | ✅ 支持（初始化共享状态） |
| 多态支持 | ✅ 高（通过不同实现类） | ✅ 中（通过子类重写） |

1. 适用场景抽象类作基类提供共性，接口作能力描述实现多态组合

   1. 何时使用抽象类

   - 多个子类有共享逻辑
   - 需要初始化状态（如基类构造函数设置公共属性）
   - 设计模板方法模式（固定算法骨架，子类实现步骤）

   1. 何时使用接口

   - 定义跨类能力
   - 组合多种行为
   - 避免单继承限制，增强灵活性

   1. 两者结合使用

   ```ts
   // 抽象类提供基础能力
   abstract class Processor {
     abstract process(data: string): void;
     log() { console.log("Processing started"); }
   }
   
   // 接口定义扩展能力
   interface Encryptable {
     encrypt(): void;
   }
   
   // 子类继承并实现接口
   class DataProcessor extends Processor implements Encryptable {
     process(data: string) { /* 具体实现 */ }
     encrypt() { /* 加密逻辑 */ }
   }[4,6](@ref)
   ```
