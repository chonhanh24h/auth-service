Trong NestJS có khá nhiều cách để triển khai Producer. Mỗi cách phù hợp với một quy mô và kiến trúc khác nhau.

Cách 1. Inject ClientProxy trực tiếp (Đơn giản nhất)

Đây là cách được NestJS hỗ trợ sẵn.

Ví dụ:

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'NOTIFICATION_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: ['amqp://rabbitmq:5672'],
          queue: 'notification',
        },
      },
    ]),
  ],
})
export class AuthModule {}

Service:

@Injectable()
export class AuthService {
  constructor(
    @Inject('NOTIFICATION_SERVICE')
    private readonly client: ClientProxy,
  ) {}

  async register(dto: RegisterDto) {
    // Save user

    this.client.emit('user.registered', {
      email: dto.email,
    });
  }
}
Ưu điểm
đơn giản
ít code
Nhược điểm

Nếu nhiều service:

AuthService

@Inject('NOTIFICATION_SERVICE')

--------------------------------

UserService

@Inject('NOTIFICATION_SERVICE')

--------------------------------

PostService

@Inject('NOTIFICATION_SERVICE')

thì việc inject lặp lại khá nhiều.

Cách 2. Tạo MQ Producer Service (Khuyến nghị)

Thay vì gọi ClientProxy ở mọi nơi.

Ta tạo

mq/
    mq.module.ts
    mq.service.ts
@Injectable()
export class MQService {
  constructor(
    @Inject('RABBITMQ')
    private readonly client: ClientProxy,
  ) {}

  publish(pattern: string, payload: any) {
    return this.client.emit(pattern, payload);
  }
}

Auth Service

@Injectable()
export class AuthService {
  constructor(
    private readonly mqService: MQService,
  ) {}

  async register() {
    ...

    this.mqService.publish(
      'user.registered',
      payload,
    );
  }
}
Ưu điểm

Nếu đổi RabbitMQ sang Kafka

Chỉ sửa

MQService

không phải sửa tất cả service.

Cách 3. Tạo Producer riêng theo Domain (Mình thích nhất)

Ví dụ

producer/
    auth.producer.ts
    user.producer.ts
    post.producer.ts

Auth Producer

@Injectable()
export class AuthProducer {
  constructor(
    private readonly mq: MQService,
  ) {}

  userRegistered(data: UserRegisteredEvent) {
    return this.mq.publish(
      'user.registered',
      data,
    );
  }

  forgotPassword(data: ForgotPasswordEvent) {
    return this.mq.publish(
      'forgot.password',
      data,
    );
  }
}

AuthService

this.authProducer.userRegistered(...);

Thay vì

this.mq.publish(
    'user.registered',
    ...
);
Ưu điểm

Không có string hardcode.

IDE auto complete.

Cách 4. Event Bus Wrapper

Đây là cách nhiều công ty lớn dùng.

Ví dụ

this.eventBus.publish(
    new UserRegisteredEvent(...)
);

UserRegisteredEvent

export class UserRegisteredEvent {
    constructor(
        public readonly userId: string,
        public readonly email: string,
    ) {}
}

EventBus

publish(event: DomainEvent)

↓

serialize

↓

RabbitMQ

↓

Consumer

Đây gần giống CQRS.

Cách 5. Outbox Pattern (Production)

Đây là cách các hệ thống lớn dùng để đảm bảo không mất message.

Flow

Transaction

Save User

Save Outbox Event

Commit

Worker

Read Outbox

Publish RabbitMQ

Mark Published

Nếu RabbitMQ chết

Outbox vẫn còn.

Worker sẽ retry.

Đây là cách đảm bảo tính nhất quán (eventual consistency) giữa database và message broker.

Cách 6. Generic Message Publisher

Ví dụ

publisher.publish({
    exchange: "...",
    routingKey: "...",
    payload: ...
});

Mọi thứ được truyền vào động.

Ưu điểm

Rất linh hoạt.

Nhược điểm

Rất dễ typo.

Với RabbitMQ thì nên dùng exchange

Thay vì

Queue

notification

nên

Exchange

events

routing key

user.registered

forgot.password

user.deleted

Producer

publish(
    exchange,
    routingKey,
    payload,
)

Consumer

Queue A

binding

user.*

-----------------

Queue B

binding

forgot.*

Đây là cách RabbitMQ phát huy thế mạnh về routing.

Mình khuyên dùng kiến trúc nào?

Với dự án NestJS microservice của bạn (Auth, User, Post, Notification, RabbitMQ), mình sẽ kết hợp nhiều lớp để vừa dễ dùng vừa dễ mở rộng:

AuthService
     │
     ▼
AuthProducer          <-- publish các event của domain Auth
     │
     ▼
MQService             <-- wrapper cho ClientProxy/amqplib
     │
     ▼
RabbitMQ

Ví dụ cấu trúc thư mục:

src/
├── common/
│   └── messaging/
│       ├── mq.module.ts
│       ├── mq.service.ts
│       └── constants.ts
├── auth/
│   ├── auth.service.ts
│   ├── producers/
│   │   └── auth.producer.ts
│   └── events/
│       ├── user-registered.event.ts
│       └── forgot-password.event.ts

Lợi ích của cách này:

AuthService chỉ chứa business logic, không biết chi tiết RabbitMQ.
AuthProducer định nghĩa rõ các event mà domain Auth có thể phát (user.registered, password.reset.requested, ...).
MQService là lớp duy nhất giao tiếp với RabbitMQ. Nếu sau này chuyển sang Kafka hoặc NATS, phần lớn code ở tầng business không cần thay đổi.
Event được định nghĩa bằng class/interface thay vì hardcode chuỗi và payload ở nhiều nơi, giúp code an toàn và dễ refactor.

Đây là kiến trúc mình thường thấy trong các dự án NestJS ở quy mô vừa và lớn vì nó giữ được sự tách biệt giữa business logic và hạ tầng messaging.